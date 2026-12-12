// Development-only real-browser playtest and screenshot capture. No game state is fabricated.
import {chromium} from '/home/hatch/workspace/tools/playwright-local/node_modules/playwright/index.mjs';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const server=spawn('/home/hatch/workspace/tools/node22/bin/node',['serve.ts','--port','8097'],{stdio:'pipe'});
await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);});
let browser;
try {
  browser=await chromium.launch({headless:true,executablePath:'/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1280,height:960},deviceScaleFactor:1});
  const errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:8097/')&&!r.url().startsWith('data:'))external.push(r.url());});
  await page.goto('http://127.0.0.1:8097/');await page.waitForTimeout(400);
  await page.screenshot({path:'screenshots/02-start.jpg',type:'jpeg',quality:86});
  await page.click('#begin');
  const snapshot=()=>page.evaluate(async()=>{const {state}=await import('./src/run.js');return JSON.parse(JSON.stringify(state));});
  const walkTo=async(target,stopBefore=0)=>{
    const route=await page.evaluate(async target=>{const {state}=await import('./src/run.js');const {findPath}=await import('./src/maze.js');return findPath(state.maze,state.player,target);},target);
    for(const id of route.slice(0,route.length-stopBefore)){
      const d=await page.evaluate(async id=>{const {state}=await import('./src/run.js');const a=state.maze.cells[state.player],b=state.maze.cells[id];return b.x>a.x?'ArrowRight':b.x<a.x?'ArrowLeft':b.y>a.y?'ArrowDown':'ArrowUp';},id);
      await page.keyboard.press(d);await page.waitForTimeout(35);
    }
  };
  // Mouse movement: choose an adjacent reachable and already charted corridor.
  const mouse=await page.evaluate(async()=>{const {state}=await import('./src/run.js');const {neighbors}=await import('./src/maze.js');const {boardGeometry}=await import('./src/render.js');const id=neighbors(state.maze,state.player)[0],c=state.maze.cells[id],g=boardGeometry(state.maze),r=document.getElementById('maze').getBoundingClientRect();return {id,x:r.left+(g.x+(c.x+.5)*g.size)*r.width/860,y:r.top+(g.y+(c.y+.5)*g.size)*r.height/568};});
  await page.mouse.click(mouse.x,mouse.y);await page.waitForTimeout(200);assert.equal((await snapshot()).player,mouse.id);
  // Capture ordinary exploration before Echo can temporarily expose every hall.
  const coverState=await snapshot();
  assert.ok(coverState.maze.cells.some(c=>c.seen));
  assert.ok(coverState.maze.cells.filter(c=>!c.seen).length>coverState.maze.cells.length*.8);
  assert.equal(coverState.maze.cells[coverState.maze.exit].seen,false);
  await page.waitForTimeout(450);await page.screenshot({path:'screenshots/01-cover.jpg',type:'jpeg',quality:86});
  const before=await snapshot();await page.keyboard.press('Space');const after=await snapshot();assert.equal(after.penalty,before.penalty+8000);assert.equal(after.charges,2);
  // Test an actual wall mutation, including a failed movement that sets facing.
  const wall=await page.evaluate(async()=>{const {state}=await import('./src/run.js');const c=state.maze.cells[state.player];return c.walls.findIndex((w,d)=>w&&((d===0&&c.y>0)||(d===1&&c.x<state.maze.cols-1)||(d===2&&c.y<state.maze.rows-1)||(d===3&&c.x>0)));});
  if(wall>=0){await page.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][wall]);await page.keyboard.press('e');const changed=await snapshot();assert.equal(changed.stitches,0);assert.equal(changed.maze.cells[changed.player].walls[wall],false);}
  let current=await snapshot();
  await walkTo(current.maze.prisms[0].id);
  current=await snapshot();await walkTo(current.maze.prisms[1].id);
  // Let the temporary full-board reveal expire before the remaining captures.
  await page.waitForTimeout(Math.max(0,current.echoUntil-await page.evaluate(()=>performance.now()))+100);
  current=await snapshot();await walkTo(current.maze.prisms[2].id);
  current=await snapshot();await walkTo(current.maze.exit,1);
  await page.waitForTimeout(400);await page.screenshot({path:'screenshots/03-gate-awakened.jpg',type:'jpeg',quality:86});
  await walkTo((await snapshot()).maze.exit);await page.waitForTimeout(350);
  assert.equal((await snapshot()).phase,'won');
  await page.screenshot({path:'screenshots/04-memory-resurfaced.jpg',type:'jpeg',quality:86});
  for(let depth=1;depth<3;depth++){
    await page.click('#next');current=await snapshot();assert.equal(current.depth,depth);assert.equal(current.charges,3-depth);
    for(const p of current.maze.prisms)await walkTo(p.id);
    await walkTo(current.maze.exit);assert.equal((await snapshot()).phase,'won');
  }
  assert.match(await page.textContent('#resultTitle'),/light home/);
  const final=await snapshot();assert.ok(final.totalSteps>0);assert.ok(final.totalTime>0);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log(JSON.stringify({browser:'Chromium 131',depthsCompleted:3,totalSteps:final.totalSteps,totalTime:final.totalTime,errors,external,screenshots:4},null,2));
  // A new expedition must generate a different maze.
  const old=JSON.stringify(final.maze.cells.map(c=>c.walls));await page.click('#next');const fresh=await snapshot();assert.equal(fresh.depth,0);assert.notEqual(JSON.stringify(fresh.maze.cells.map(c=>c.walls)),old);
} finally {await browser?.close();server.kill();}
