import type {Theme} from './themes';
export type Burst={placed:number[];cleared:number[];special:number[];start:number;duration:number};
export function makeBurst(placed:number[],cleared:number[],special:number[],start:number):Burst{
 return {placed:[...new Set(placed)],cleared:[...new Set(cleared)],special:[...new Set(special)],start,duration:cleared.length||special.length?420:150};
}
export function drawBurst(ctx:CanvasRenderingContext2D,cell:number,t:Theme,b:Burst,now:number){
 const elapsed=Math.max(0,now-b.start),p=elapsed/b.duration;if(p>=1)return;
 ctx.save();
 if(elapsed<150){const q=elapsed/150;for(const i of b.placed){ctx.globalAlpha=(1-q)*.75;ctx.strokeStyle=t.light;ctx.lineWidth=Math.max(1,cell*.065);const inset=cell*(.12-.07*q);ctx.beginPath();ctx.roundRect(i%8*cell+inset,Math.floor(i/8)*cell+inset,cell-2*inset,cell-2*inset,cell*.13);ctx.stroke();}}
 for(const [cells,special] of [[b.cleared,false],[b.special,true]] as const){
  for(const i of cells){const x=(i%8+.5)*cell,y=(Math.floor(i/8)+.5)*cell;ctx.globalAlpha=Math.max(0,1-p)*.8;ctx.fillStyle=special?t.block:t.light;const w=cell*(1-p)*.78;ctx.beginPath();ctx.roundRect(x-w/2,y-w/2,w,w,Math.min(w/3,cell*.13));ctx.fill();
   for(let k=0;k<3;k++){const a=(i*2.399+k*2.094),d=cell*(.15+.65*p),s=Math.max(1,cell*.09*(1-p));ctx.globalAlpha=(1-p)*.9;ctx.fillStyle=k%2?t.dark:t.block;ctx.beginPath();ctx.arc(x+Math.cos(a)*d,y+Math.sin(a)*d,s,0,Math.PI*2);ctx.fill();}
  }
 }
 ctx.restore();
}
