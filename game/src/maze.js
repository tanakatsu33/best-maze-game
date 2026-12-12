// A braided depth-first labyrinth. A spanning tree guarantees every prism is reachable.
export const DIRECTIONS = [[0,-1],[1,0],[0,1],[-1,0]];
export function generateMaze(depth) {
  const cols = 15 + depth * 2, rows = 11 + depth * 2;
  const cells = Array.from({length:cols*rows}, (_,id)=>({id,x:id%cols,y:Math.floor(id/cols),walls:[true,true,true,true],seen:false,visits:0}));
  const stack=[0], carved=new Set([0]);
  while(stack.length) {
    const current=cells[stack.at(-1)];
    const choices=DIRECTIONS.map(([dx,dy],d)=>({x:current.x+dx,y:current.y+dy,d})).filter(p=>p.x>=0&&p.y>=0&&p.x<cols&&p.y<rows&&!carved.has(p.y*cols+p.x));
    if(!choices.length){stack.pop();continue;}
    const next=choices[Math.floor(Math.random()*choices.length)];
    const id=next.y*cols+next.x;
    current.walls[next.d]=false;cells[id].walls[(next.d+2)%4]=false;carved.add(id);stack.push(id);
  }
  // Modest loops reward route planning instead of forcing a single corridor solution.
  for(let i=0;i<cols*rows*.035;i++) {
    const c=cells[Math.floor(Math.random()*cells.length)],d=Math.floor(Math.random()*4),[dx,dy]=DIRECTIONS[d];
    const n=cells.find(n=>n.x===c.x+dx&&n.y===c.y+dy);
    if(n){c.walls[d]=false;n.walls[(d+2)%4]=false;}
  }
  const maze={cols,rows,cells,start:0,exit:0,prisms:[]};
  const distances=distanceMap(maze,0);
  maze.exit=distances.indexOf(Math.max(...distances));
  // Farthest-point sampling distributes required detours across the maze.
  const anchors=[0,maze.exit];
  for(let i=0;i<3;i++) {
    const maps=anchors.map(a=>distanceMap(maze,a));
    const scores=cells.map(c=>Math.min(...maps.map(m=>m[c.id])));
    const id=scores.indexOf(Math.max(...scores));
    maze.prisms.push({id,taken:false});anchors.push(id);
  }
  return maze;
}
export function neighbors(maze,id) {
  const c=maze.cells[id];
  return DIRECTIONS.flatMap(([dx,dy],d)=>c.walls[d]?[]:[(c.y+dy)*maze.cols+c.x+dx]);
}
export function distanceMap(maze,start) {
  const distance=Array(maze.cells.length).fill(-1),queue=[start];distance[start]=0;
  for(let i=0;i<queue.length;i++) for(const n of neighbors(maze,queue[i])) if(distance[n]<0){distance[n]=distance[queue[i]]+1;queue.push(n);}
  return distance;
}
export function findPath(maze,start,target,onlySeen=false) {
  const previous=new Map([[start,null]]),queue=[start];
  for(let i=0;i<queue.length;i++) {
    const id=queue[i];if(id===target)break;
    for(const n of neighbors(maze,id))if(!previous.has(n)&&(!onlySeen||maze.cells[n].seen)){previous.set(n,id);queue.push(n);}
  }
  if(!previous.has(target))return [];
  const path=[];for(let n=target;n!==start;n=previous.get(n))path.unshift(n);
  return path;
}
export function revealAround(maze,id,radius=2) {
  // Survey follows open passages, never geometric proximity through stone.
  const queue=[[id,0]],visited=new Set([id]);
  for(let i=0;i<queue.length;i++) {
    const [current,distance]=queue[i];
    maze.cells[current].seen=true;
    if(distance>=radius)continue;
    for(const n of neighbors(maze,current))if(!visited.has(n)){
      visited.add(n);queue.push([n,distance+1]);
    }
  }
  maze.cells[id].visits++;
}
