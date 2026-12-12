// Original canvas illustration: cut-stone walls above ink-water, etched trails and luminous relics.
const mint='#a1ffe0',gold='#ffd791';
export function boardGeometry(maze) {
  const size=Math.min(728/maze.cols,468/maze.rows);
  return {size,x:(860-size*maze.cols)/2,y:(568-size*maze.rows)/2};
}
function line(ctx,x,y,xx,yy,color,width=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
function diamond(ctx,x,y,r,color){ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r*.65,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.65,y);ctx.closePath();ctx.fillStyle=color;ctx.fill();}
function glow(ctx,x,y,r,color){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
export function renderArchive(ctx,state,now) {
  const {maze,player}=state,{size:s,x:ox,y:oy}=boardGeometry(maze),pulse=state.echoUntil>now;
  const bg=ctx.createLinearGradient(0,0,860,568);bg.addColorStop(0,'#0c2932');bg.addColorStop(1,'#06151f');ctx.fillStyle=bg;ctx.fillRect(0,0,860,568);
  // Water contour lines and distant sediment. Deterministic decoration, never an external asset.
  for(let i=0;i<30;i++) {
    const y=i*21+Math.sin(now*.0003+i)*3;
    ctx.beginPath();for(let x=0;x<=860;x+=20){const yy=y+Math.sin(x*.012+i)*9;if(x===0)ctx.moveTo(x,yy);else ctx.lineTo(x,yy);}
    ctx.strokeStyle=i%3?'#17384155':'#32606a44';ctx.lineWidth=1;ctx.stroke();
  }
  for(let i=0;i<65;i++){const x=(i*193+27)%860,y=(i*89+11)%568;ctx.fillStyle='#92d4be';ctx.globalAlpha=.1+.12*Math.sin(now*.0005+i);ctx.fillRect(x,y,1.4,1.4);}ctx.globalAlpha=1;
  const bw=maze.cols*s,bh=maze.rows*s;
  ctx.fillStyle='#020e17aa';ctx.fillRect(ox-13,oy+4,bw+26,bh+23);
  ctx.strokeStyle='#3d6b6d';ctx.lineWidth=1;ctx.strokeRect(ox-14,oy-14,bw+28,bh+28);
  // Opaque, featureless ink hides uncharted topology rather than dimming it.
  ctx.fillStyle='#081a23';ctx.fillRect(ox,oy,bw,bh);
  for(const c of maze.cells) {
    if(!c.seen&&!pulse)continue;
    const x=ox+c.x*s,y=oy+c.y*s;
    ctx.fillStyle=c.visits?'#24474b':'#1b3941';ctx.fillRect(x,y,s,s);
    ctx.strokeStyle='#31535a55';ctx.lineWidth=.5;ctx.strokeRect(x+3,y+3,s-6,s-6);
    if(c.visits){ctx.fillStyle='#8bcdb655';ctx.beginPath();ctx.arc(x+s/2,y+s/2,1.7,0,Math.PI*2);ctx.fill();}
  }
  // The thread is the actual route walked, not a solution overlay.
  if(state.trail.length>1){ctx.beginPath();state.trail.forEach((id,i)=>{const c=maze.cells[id],x=ox+(c.x+.5)*s,y=oy+(c.y+.5)*s;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.strokeStyle='#73d8b866';ctx.lineWidth=2;ctx.lineJoin='round';ctx.stroke();}
  // A dashed gold thread previews only the path the player explicitly queued.
  if(state.route.length){ctx.beginPath();const ids=[state.player,...state.route];ids.forEach((id,i)=>{const c=maze.cells[id],x=ox+(c.x+.5)*s,y=oy+(c.y+.5)*s;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.setLineDash([3,5]);ctx.strokeStyle='#ffd791aa';ctx.lineWidth=2;ctx.stroke();ctx.setLineDash([]);}
  // Stone walls: dark submerged footing, solid face, thin luminous top bevel.
  for(const c of maze.cells) {
    if(!c.seen&&!pulse)continue;
    const x=ox+c.x*s,y=oy+c.y*s;
    const segments=[];
    if(c.walls[0])segments.push([x,y,x+s,y]);
    if(c.walls[3])segments.push([x,y,x,y+s]);
    // Include south/east boundaries when the neighbor is hidden: the wall
    // belongs to the visible room even if its usual drawing owner is unseen.
    if(c.walls[2]&&(c.y===maze.rows-1||(!pulse&&!maze.cells[c.id+maze.cols].seen)))segments.push([x,y+s,x+s,y+s]);
    if(c.walls[1]&&(c.x===maze.cols-1||(!pulse&&!maze.cells[c.id+1].seen)))segments.push([x+s,y,x+s,y+s]);
    for(const [a,b,d,e]of segments){line(ctx,a,b+5,d,e+5,'#05151c',8);line(ctx,a,b,d,e,'#527c7e',7);line(ctx,a,b-2,d,e-2,'#8cb7ae',1.3);}
  }
  // Etched corner ornaments imply a larger submerged structure.
  for(const [x,y,k]of [[ox-24,oy-24,1],[ox+bw+24,oy-24,-1],[ox-24,oy+bh+24,1],[ox+bw+24,oy+bh+24,-1]]){diamond(ctx,x,y,4,'#7c9c90');line(ctx,x,y,x+k*20,y,'#76958a');}
  const start=maze.cells[0];ctx.fillStyle='#8aaba9';ctx.font='8px Arial';ctx.textAlign='left';ctx.fillText('ENTRY',ox,oy-23);
  // Prisms are landmarks even beyond the surveyed area; walls still demand navigation.
  maze.prisms.forEach((prism,i)=>{
    if(prism.taken)return;
    const c=maze.cells[prism.id],x=ox+(c.x+.5)*s,y=oy+(c.y+.5)*s,bob=Math.sin(now*.002+i)*2;
    glow(ctx,x,y,s*.9,'#63f5d92d');
    ctx.strokeStyle='#6ee6cb66';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,y+8,s*.28,s*.13,0,0,Math.PI*2);ctx.stroke();
    diamond(ctx,x,y-2+bob,s*.23,'#75dfc5');diamond(ctx,x-1,y-4+bob,s*.13,'#d9fff1');
    ctx.fillStyle='#d6fff0';ctx.font='bold 9px Arial';ctx.textAlign='center';ctx.fillText(['Ⅰ','Ⅱ','Ⅲ'][i],x,y-s*.34-5);
  });
  const exit=maze.cells[maze.exit],ex=ox+(exit.x+.5)*s,ey=oy+(exit.y+.5)*s,unlocked=maze.prisms.every(p=>p.taken);
  if(exit.seen||pulse){
  glow(ctx,ex,ey,s*1.2,unlocked?'#ffcf7355':'#ffcf7322');
  ctx.save();ctx.translate(ex,ey);ctx.strokeStyle=gold;ctx.lineWidth=2.5;
  ctx.beginPath();ctx.ellipse(0,0,s*.27,s*.36,0,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#ffd79155';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,0,s*.36,s*.46,0,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle=gold;ctx.font=`${s*.4}px Georgia`;ctx.textAlign='center';ctx.fillText(unlocked?'✧':'↗',0,s*.13);
  ctx.font='bold 8px Arial';ctx.fillText('EXIT',0,-s*.5-3);ctx.restore();
  }
  // A little lantern-bearing cartographer, with a soft reflection underneath.
  const c=maze.cells[player],targetX=ox+(c.x+.5)*s,targetY=oy+(c.y+.5)*s;
  state.drawX??=targetX;state.drawY??=targetY;state.drawX+=(targetX-state.drawX)*.42;state.drawY+=(targetY-state.drawY)*.42;
  const px=state.drawX,py=state.drawY;
  glow(ctx,px,py,s*1.4,'#9bffd832');ctx.fillStyle='#030f18aa';ctx.beginPath();ctx.ellipse(px,py+9,9,4,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#84cbbb';ctx.beginPath();ctx.moveTo(px,py-7);ctx.lineTo(px+7,py+7);ctx.lineTo(px,py+10);ctx.lineTo(px-7,py+7);ctx.closePath();ctx.fill();
  ctx.fillStyle='#e6f6df';ctx.beginPath();ctx.arc(px,py-5,4.5,0,Math.PI*2);ctx.fill();
  glow(ctx,px+8,py,14,'#ffd78b88');diamond(ctx,px+8,py,3,gold);
  const direction=[[0,-1],[1,0],[0,1],[-1,0]][state.facing];
  diamond(ctx,px+direction[0]*s*.37,py+direction[1]*s*.37,2.5,'#f7d995');
  if(state.bumpUntil>now){ctx.strokeStyle='#ffc096';ctx.lineWidth=2;ctx.beginPath();ctx.arc(px,py,15,0,Math.PI*2);ctx.stroke();}
  if(pulse){const r=(1-(state.echoUntil-now)/4000)*700;ctx.strokeStyle='#95ffe077';ctx.lineWidth=2;ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.stroke();}
  ctx.textAlign='left';ctx.font='9px Arial';ctx.fillStyle='#7c9da4';ctx.fillText('N',24,29);line(ctx,27,35,27,55,'#638d93');line(ctx,24,39,27,35,'#638d93');line(ctx,30,39,27,35,'#638d93');
  ctx.textAlign='right';ctx.fillStyle='#6c9099';ctx.font='9px Arial';ctx.fillText('THE ARCHIVE / '+maze.cols+' × '+maze.rows,835,543);
}
export function renderExploredMinimap(ctx,state) {
  const {maze}=state,s=Math.min(220/maze.cols,155/maze.rows),ox=(240-s*maze.cols)/2,oy=(180-s*maze.rows)/2;
  ctx.fillStyle='#081a23';ctx.fillRect(0,0,240,180);
  for(const c of maze.cells){const x=ox+c.x*s,y=oy+c.y*s;if(!c.seen){ctx.fillStyle='#1c354044';ctx.fillRect(x+s/2,y+s/2,1,1);continue;}
    ctx.fillStyle=c.visits?'#578f89':'#304e5a';ctx.fillRect(x,y,s,s);ctx.strokeStyle='#071b24';ctx.lineWidth=1;
    if(c.walls[0])line(ctx,x,y,x+s,y,'#071b24');if(c.walls[3])line(ctx,x,y,x,y+s,'#071b24');if(c.walls[1])line(ctx,x+s,y,x+s,y+s,'#071b24');if(c.walls[2])line(ctx,x,y+s,x+s,y+s,'#071b24');
  }
  const e=maze.cells[maze.exit];if(e.seen){ctx.strokeStyle=gold;ctx.lineWidth=1.5;ctx.strokeRect(ox+e.x*s+2,oy+e.y*s+2,s-4,s-4);}
  const p=maze.cells[state.player];ctx.fillStyle=mint;ctx.beginPath();ctx.arc(ox+(p.x+.5)*s,oy+(p.y+.5)*s,3,0,Math.PI*2);ctx.fill();
}
