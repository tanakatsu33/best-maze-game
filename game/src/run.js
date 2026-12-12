import {generateMaze,DIRECTIONS,revealAround,findPath} from './maze.js';
import {renderArchive,renderExploredMinimap,boardGeometry} from './render.js';
import {sound,toggleSound} from './audio.js';
const $=id=>document.getElementById(id);
const canvas=$('maze'),ctx=canvas.getContext('2d'),map=$('minimap').getContext('2d');
const NAMES=['The Glass Vestibule','The Tidal Stacks','The Heart Below'];
export const state={maze:null,depth:0,player:0,steps:0,elapsed:0,penalty:0,charges:3,stitches:1,facing:1,echoUntil:0,bumpUntil:0,trail:[0],route:[],phase:'intro',totalTime:0,totalSteps:0};
let last=performance.now(),moveAt=0,held=null,lastUI=0;
export function startDepth(depth) {
  Object.assign(state,{maze:generateMaze(depth),depth,player:0,steps:0,elapsed:0,penalty:0,charges:3-depth,stitches:1,facing:1,echoUntil:0,bumpUntil:0,trail:[0],route:[],drawX:null,drawY:null});
  revealAround(state.maze,0);
  $('depth').textContent=`DEPTH 0${depth+1} / 03`;$('levelName').textContent=NAMES[depth];
  $('seed').textContent=`ARCHIVE / ${String(Math.floor(Math.random()*9000)+1000)}`;
  $('message').textContent='Three prisms lie in the flooded halls. Find them to open the golden return gate.';
  $('missionTitle').textContent='Bring back the light.';
  updateHUD();
}
function formatTime(ms){const sec=Math.floor(ms/1000);return `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;}
export function updateHUD(){
  const found=state.maze.prisms.filter(p=>p.taken).length,percent=Math.round(state.maze.cells.filter(c=>c.seen).length/state.maze.cells.length*100);
  $('timer').innerHTML=`${formatTime(state.elapsed+state.penalty)}<span>.${Math.floor((state.elapsed+state.penalty)%1000/100)}</span>`;
  $('steps').textContent=String(state.steps).padStart(3,'0');$('prisms').textContent=Array.from({length:3},(_,i)=>i<found?'◆':'◇').join(' ');
  $('percent').textContent=percent+'%';$('charges').textContent=`${state.charges} LEFT · +8s / USE`;
  $('stitchCharge').textContent=`${state.stitches} LEFT · +12s`;
  $('stitch').disabled=state.stitches===0;
  $('objective').textContent=found===3?'Gate awakened. Reach the gold exit.':`Recover ${3-found} prism${found===2?'':'s'}. Wake the gate.`;
  $('objectiveLabel').textContent=found===3?'THE WAY HOME IS OPEN':'YOUR OBJECTIVE';
  $('prismList').innerHTML=state.maze.prisms.map((p,i)=>`<span class="${p.taken?'found':''}">${['Ⅰ','Ⅱ','Ⅲ'][i]} &nbsp; ${p.taken?'RECOVERED ✦':'STILL LOST'}</span>`).join('');
  $('status').textContent=state.phase==='intro'?'READY TO DESCEND':state.phase==='won'?'MEMORY RESURFACED':state.echoUntil>performance.now()?'ECHO ACTIVE · +8s':found===3?'FOLLOW THE GOLD':'CHART THE UNKNOWN';
}
export function stepTo(id){
  if(state.phase!=='playing')return false;
  const c=state.maze.cells[state.player],next=state.maze.cells[id];
  const d=DIRECTIONS.findIndex(([dx,dy])=>next&&c.x+dx===next.x&&c.y+dy===next.y);
  if(d<0||c.walls[d]){state.bumpUntil=performance.now()+180;sound('wall');return false;}
  state.player=id;state.steps++;state.trail.push(id);if(state.trail.length>500)state.trail.shift();revealAround(state.maze,id);
  const prism=state.maze.prisms.find(p=>p.id===id&&!p.taken);
  if(prism){prism.taken=true;sound('prism');$('message').textContent='A memory recovered. Its light is yours to keep.';}else sound('step');
  if(state.maze.prisms.every(p=>p.taken)){$('missionTitle').textContent='The gate is awake.';$('message').textContent='All three memories are safe. Follow the gold portal and return to the surface.';}
  if(id===state.maze.exit){if(state.maze.prisms.every(p=>p.taken))finishDepth();else{$('message').textContent='The gate is sleeping. Recover all three memory prisms first.';sound('wall');}}
  updateHUD();return true;
}
function moveDirection(d){state.facing=d;const c=state.maze.cells[state.player],[dx,dy]=DIRECTIONS[d];if(c.walls[d]){state.bumpUntil=performance.now()+180;sound('wall');return;}stepTo((c.y+dy)*state.maze.cols+c.x+dx);}
export function echoPulse(){if(state.phase!=='playing'||state.charges<=0)return;state.charges--;state.penalty+=8000;state.echoUntil=performance.now()+4000;sound('echo');$('message').textContent='Echo sounding. The halls are revealed for four seconds. Your survey still belongs to your footsteps.';updateHUD();}
export function phaseStitch(){
  if(state.phase!=='playing'||state.stitches<1)return;
  const c=state.maze.cells[state.player],d=state.facing,[dx,dy]=DIRECTIONS[d],x=c.x+dx,y=c.y+dy;
  if(x<0||y<0||x>=state.maze.cols||y>=state.maze.rows||!c.walls[d]){$('message').textContent='Face an interior wall (try walking into it), then press E to stitch a shortcut.';return;}
  const next=state.maze.cells[y*state.maze.cols+x];c.walls[d]=false;next.walls[(d+2)%4]=false;
  state.stitches--;state.penalty+=12000;state.route=[];sound('echo');
  $('message').textContent='Stone becomes light. A new shortcut is open. +12 seconds.';updateHUD();
}
function finishDepth(){
  state.phase='won';held=null;state.route=[];sound('win');
  const time=state.elapsed+state.penalty;state.totalTime+=time;state.totalSteps+=state.steps;
  const final=state.depth===2;
  $('resultEyebrow').textContent=final?'EXPEDITION COMPLETE':`DEPTH 0${state.depth+1} / CHARTED`;
  $('resultTitle').innerHTML=final?'You brought<br>the light home.':'A memory<br>resurfaced.';
  $('resultText').textContent=final?'Nine memories recovered. Three labyrinths left behind.':'Three memories recovered. The golden gate carried you home.';
  $('resultTime').textContent=formatTime(final?state.totalTime:time);
  $('resultSteps').textContent=final?state.totalSteps:state.steps;
  $('resultMap').textContent=Math.round(state.maze.cells.filter(c=>c.seen).length/state.maze.cells.length*100)+'%';
  $('next').textContent=final?'A NEW EXPEDITION →':`DESCEND TO DEPTH 0${state.depth+2} →`;
  $('resultHint').textContent=final?'Time and steps are totals across all three depths.':'Longer halls. Fewer echoes. A new way home.';
  $('results').classList.remove('hidden');
}
function newExpedition(){state.totalTime=0;state.totalSteps=0;state.phase='playing';held=null;startDepth(0);$('results').classList.add('hidden');$('overlay').classList.add('hidden');sound('start');canvas.focus();}
$('begin').onclick=newExpedition;
$('restart').onclick=()=>{if(state.phase!=='playing'||confirm('Leave this expedition and generate a new maze?'))newExpedition();};
$('next').onclick=()=>{if(state.depth===2){newExpedition();return;}state.phase='playing';startDepth(state.depth+1);$('results').classList.add('hidden');sound('start');canvas.focus();};
$('sound').onclick=()=>{$('sound').textContent=toggleSound()?'SOUND ON ♫':'SOUND OFF ♫';};$('sonar').onclick=echoPulse;$('stitch').onclick=phaseStitch;
const keyDirections={ArrowUp:0,w:0,W:0,ArrowRight:1,d:1,D:1,ArrowDown:2,s:2,S:2,ArrowLeft:3,a:3,A:3};
window.addEventListener('keydown',event=>{
  if(event.code==='KeyE'&&!event.repeat){event.preventDefault();phaseStitch();return;}
  if(event.code==='Space'){event.preventDefault();if(!event.repeat)echoPulse();return;}
  const d=keyDirections[event.key];if(d===undefined)return;event.preventDefault();if(state.phase!=='playing')return;
  if(!event.repeat){held=d;state.route=[];moveDirection(d);moveAt=performance.now()+155;}
});
window.addEventListener('keyup',event=>{if(keyDirections[event.key]===held)held=null;});
window.addEventListener('blur',()=>{held=null;state.route=[];});
canvas.addEventListener('pointerdown',event=>{
  if(state.phase!=='playing')return;held=null;
  const bounds=canvas.getBoundingClientRect(),g=boardGeometry(state.maze),x=(event.clientX-bounds.left)*860/bounds.width,y=(event.clientY-bounds.top)*568/bounds.height;
  const cx=Math.floor((x-g.x)/g.size),cy=Math.floor((y-g.y)/g.size);
  if(cx<0||cy<0||cx>=state.maze.cols||cy>=state.maze.rows)return;
  const id=cy*state.maze.cols+cx;
  const echoActive=state.echoUntil>performance.now();
  if(!state.maze.cells[id].seen&&!echoActive){$('message').textContent='Uncharted passage. Walk closer to survey it, or send an echo.';return;}
  state.route=findPath(state.maze,state.player,id,!echoActive);moveAt=performance.now();canvas.focus();
});
function frame(now){
  const dt=Math.min(now-last,100);last=now;
  if(state.phase==='playing'&&!document.hidden){state.elapsed+=dt;if(now>=moveAt){if(held!==null){moveDirection(held);moveAt=now+125;}else if(state.route.length){stepTo(state.route.shift());moveAt=now+100;}}}
  renderArchive(ctx,state,now);renderExploredMinimap(map,state);
  if(now-lastUI>90){updateHUD();lastUI=now;}
  requestAnimationFrame(frame);
}
startDepth(0);requestAnimationFrame(frame);
