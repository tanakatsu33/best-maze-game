// Local guardrail tests, not make.fun's sealed scorer or transcript checker.
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,readdirSync,statSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {buildDossier,htmlFacts,sourceImports,resolveGamePath} from '../vendor/makefun-game.ts';
import {generateMaze,distanceMap,findPath} from '../game/src/maze.js';
const root=new URL('../',import.meta.url).pathname,node='/home/hatch/workspace/tools/node22/bin/node';
for(let depth=0;depth<3;depth++)for(let trial=0;trial<100;trial++){
  const maze=generateMaze(depth),distances=distanceMap(maze,0);
  assert.ok(distances.every(d=>d>=0),'Maze must be fully connected');
  assert.equal(new Set([0,maze.exit,...maze.prisms.map(p=>p.id)]).size,5);
  for(const p of maze.prisms)assert.ok(findPath(maze,0,p.id).length>0);
}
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
  console.log('PASS: 300 connected mazes, distinct reachable objectives, JS parsing, local static references, image caps, two byte-identical packages, dossier rebuilt exactly.');
}finally{rmSync(a,{recursive:true,force:true});rmSync(b,{recursive:true,force:true});}
