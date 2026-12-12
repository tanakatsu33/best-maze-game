// Local guardrail tests, not make.fun's sealed scorer or transcript checker.
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,readdirSync,statSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {buildDossier,htmlFacts,sourceImports,resolveGamePath} from '../vendor/makefun-game.ts';
import {generateMaze,distanceMap,findPath,revealAround} from '../game/src/maze.js';
import {renderArchive,renderExploredMinimap} from '../game/src/render.js';
const root=new URL('../',import.meta.url).pathname,node='/home/hatch/workspace/tools/node22/bin/node';
for(let depth=0;depth<3;depth++)for(let trial=0;trial<100;trial++){
  const maze=generateMaze(depth),distances=distanceMap(maze,0);
  assert.ok(distances.every(d=>d>=0),'Maze must be fully connected');
  revealAround(maze,0);
  assert.deepEqual(maze.cells.map(c=>c.seen),distances.map(d=>d<=2),'Survey must follow passage distance');
  assert.equal(maze.cells[0].visits,1);
  assert.ok(maze.cells.slice(1).every(c=>c.visits===0));
  assert.equal(new Set([0,maze.exit,...maze.prisms.map(p=>p.id)]).size,5);
  for(const p of maze.prisms)assert.ok(findPath(maze,0,p.id).length>0);
}
// A nearby cell behind stone stays hidden; walking reveals and retains halls.
const survey={cols:2,rows:2,cells:Array.from({length:4},(_,id)=>({id,x:id%2,y:Math.floor(id/2),walls:[true,true,true,true],seen:false,visits:0}))};
for(const [a,d,b] of [[0,2,2],[2,1,3],[3,0,1]]){survey.cells[a].walls[d]=false;survey.cells[b].walls[(d+2)%4]=false;}
revealAround(survey,0);assert.equal(survey.cells[1].seen,false);
revealAround(survey,2);assert.ok(survey.cells.every(c=>c.seen));
// Record canvas operations: changing wholly hidden topology must not change art.
function drawing(render,state){
  const calls=[],gradient={addColorStop(){}};
  const ctx=new Proxy({}, {get:(_,key)=> (...args)=>{calls.push([key,...args]);return gradient;},set:(_,key,value)=>{calls.push([key,value===gradient?'gradient':value]);return true;}});
  render(ctx,structuredClone(state),1000);return calls;
}
const fogMaze=generateMaze(0);fogMaze.cells[0].seen=true;fogMaze.exit=fogMaze.cells.length-1;fogMaze.prisms=[];
const fogState={maze:fogMaze,player:0,trail:[0],route:[],facing:1,echoUntil:0,bumpUntil:0};
const hiddenChange=structuredClone(fogState);hiddenChange.maze.cells.at(-1).walls=[false,false,false,false];
assert.deepEqual(drawing(renderArchive,fogState),drawing(renderArchive,hiddenChange),'Hidden walls must not be rendered');
assert.ok(!drawing(renderArchive,fogState).some(c=>c[0]==='fillText'&&c[1]==='EXIT'));
const discovered=structuredClone(fogState);discovered.maze.cells.at(-1).seen=true;
assert.ok(drawing(renderArchive,discovered).some(c=>c[0]==='fillText'&&c[1]==='EXIT'));
assert.ok(drawing(renderExploredMinimap,discovered).filter(c=>c[0]==='strokeRect').length>drawing(renderExploredMinimap,fogState).filter(c=>c[0]==='strokeRect').length);
const echo=structuredClone(fogState);echo.echoUntil=2000;
assert.ok(drawing(renderArchive,echo).some(c=>c[0]==='fillText'&&c[1]==='EXIT'));
assert.ok(fogState.maze.cells.slice(1).every(c=>!c.seen),'Echo rendering must not survey cells');
const sourceFiles=['src/run.js','src/maze.js','src/render.js','src/audio.js'];
for(const file of sourceFiles){const result=spawnSync(node,['--check',join(root,'game',file)],{encoding:'utf8'});assert.equal(result.status,0,result.stderr);for(const ref of sourceImports(readFileSync(join(root,'game',file),'utf8'))){const resolved=resolveGamePath(ref,file);assert.ok(resolved);assert.ok(statSync(join(root,'game',resolved)).isFile());}}
const facts=htmlFacts(readFileSync(join(root,'game/index.html'),'utf8'));
for(const ref of [...facts.scripts.map(s=>s.src),...facts.links.map(s=>s.href),...facts.resources.map(s=>s.src)].filter(Boolean))if(!ref.startsWith('data:'))assert.ok(statSync(join(root,'game',ref)).isFile());
const shots=readdirSync(join(root,'screenshots')).sort();assert.equal(shots.length,4);
for(const file of shots){
  const b=readFileSync(join(root,'screenshots',file));assert.ok(b.length<=262144);assert.equal(b.readUInt16BE(0),0xffd8);assert.equal(b.readUInt16BE(b.length-2),0xffd9);
  let width=0,height=0;
  for(let pos=2;pos<b.length-4;){assert.equal(b[pos],255);const marker=b[pos+1],length=b.readUInt16BE(pos+2);if([0xc0,0xc1,0xc2].includes(marker)){height=b.readUInt16BE(pos+5);width=b.readUInt16BE(pos+7);break;}pos+=length+2;}
  assert.ok(Math.max(width,height)<=1280&&Math.min(width,height)>=480);console.log(`${file}: ${width}x${height}, ${b.length} bytes`);
}
const a=mkdtempSync(join(tmpdir(),'lumen-a-')),b=mkdtempSync(join(tmpdir(),'lumen-b-'));
function manifest(dir,prefix=''){return readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name)).flatMap(e=>{const p=join(dir,e.name),key=prefix+e.name;return e.isDirectory()?manifest(p,key+'/'):[[key,createHash('sha256').update(readFileSync(p)).digest('hex')]];});}
try{
  for(const destination of [a,b]){const result=spawnSync(node,['main.ts'],{cwd:root,env:{...process.env,MAKEFUN_OUTPUT_DIR:destination},encoding:'utf8'});assert.equal(result.status,0,result.stderr);console.log(result.stdout.trim());}
  assert.deepEqual(manifest(a),manifest(b));
  const caps={text_max_bytes:163840,screenshots:{max:4,max_bytes:262144},game_max_files:993,game_max_bytes:50331648,game_path_max_bytes:1000};
  assert.ok(readFileSync(join(a,'dossier.json')).equals(Buffer.from(buildDossier(a,caps))), 'Dossier must match rebuilt bytes');
  assert.ok(statSync(join(a,'dossier.json')).size<=1572864);
  console.log('PASS: passage-based survey, opaque fog, discovered exits, temporary Echo, 300 connected mazes, distinct reachable objectives, JS parsing, local static references, image caps, two byte-identical packages, dossier rebuilt exactly.');
}finally{rmSync(a,{recursive:true,force:true});rmSync(b,{recursive:true,force:true});}
