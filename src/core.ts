export type Cell = 0 | 1 | 2;
export type Point = [number, number];
export type Shape = {family:string; group:number; cells:Point[]};
export type Rule = 'normal' | 'obstacle' | 'limit' | 'combo';
export type Levels = Record<string,number>;
export type Core = {board:Cell[]; score:number; combo:number; misses:number; lines:number; moves:number; maxCombo:number; large:number; crossed:boolean; perfect:boolean; perfectCount:number; operation:boolean; rewindBonus:boolean; recoveryBonus:boolean; stage:number; difficulty:number; rule:Rule; character:string; levels:Levels};
export type Rng = {seed:number;algorithm?:1};
export type Move = {slot:number; x:number; y:number};

const bases:[string,number,Point[]][]=[["single",0,[[0,0]]],["domino",0,[[0,0],[1,0]]],["triple",1,[[0,0],[1,0],[2,0]]],["smallL",1,[[0,0],[0,1],[1,1]]],["I",1,[[0,0],[1,0],[2,0],[3,0]]],["O",1,[[0,0],[1,0],[0,1],[1,1]]],["T",1,[[0,0],[1,0],[2,0],[1,1]]],["L",1,[[0,0],[0,1],[0,2],[1,2]]],["J",1,[[1,0],[1,1],[1,2],[0,2]]],["S",1,[[1,0],[2,0],[0,1],[1,1]]],["Z",1,[[0,0],[1,0],[1,1],[2,1]]],["five",2,[[0,0],[1,0],[2,0],[3,0],[4,0]]],["rect",2,[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]]],["square",2,[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2]]]];
export function normalize(cells:Point[]):Point[]{const x=Math.min(...cells.map(p=>p[0])),y=Math.min(...cells.map(p=>p[1]));return cells.map(p=>[p[0]-x,p[1]-y] as Point).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);}
export function rotate(shape:Shape):Shape{return {...shape,cells:normalize(shape.cells.map(([x,y])=>[-y,x]))};}
export function catalog():Shape[]{return bases.flatMap(([family,group,cells])=>{let p={family,group,cells:normalize(cells)},out:Shape[]=[];for(let i=0;i<4;i++){if(!out.some(s=>JSON.stringify(s.cells)===JSON.stringify(p.cells)))out.push(p);p=rotate(p);}return out;});}
export const SHAPES=catalog();
export function random(r:Rng):number{let x=r.seed>>>0||1;x^=x<<13;x^=x>>>17;x^=x<<5;r.seed=x>>>0;return r.seed/4294967296;}
export function pick<T>(items:T[],weights:number[],r:Rng):T | undefined{let t=weights.reduce((a,b)=>a+b,0);if(!items.length||t<=0)return undefined;let v=random(r)*t;for(let i=0;i<items.length;i++){v-=weights[i];if(v<0)return items[i];}return items[items.length-1];}
export function initial(stage:number,difficulty:number,rule:Rule,character:string,levels:Levels):Core{const board:Cell[]=Array(64).fill(0);if(rule==="obstacle"){for(const [x,y] of [[2,2],[5,2],[2,5],[5,5],...(stage===5?[[3,3],[4,4]]:[])])board[y*8+x]=2;}return {board,score:0,combo:0,misses:0,lines:0,moves:0,maxCombo:0,large:0,crossed:false,perfect:false,perfectCount:0,operation:false,rewindBonus:false,recoveryBonus:false,stage,difficulty,rule,character,levels:{...levels}};}
export function legal(board:Cell[],shape:Shape,x:number,y:number):boolean{return Number.isInteger(x)&&Number.isInteger(y)&&shape.cells.every(([dx,dy])=>x+dx>=0&&x+dx<8&&y+dy>=0&&y+dy<8&&board[(y+dy)*8+x+dx]===0);}
export function positions(board:Cell[],shape:Shape):{x:number;y:number}[]{const out:{x:number;y:number}[]=[];for(let y=0;y<8;y++)for(let x=0;x<8;x++)if(legal(board,shape,x,y))out.push({x,y});return out;}
export function completed(board:Cell[]):{rows:number[];cols:number[]}{const rows:number[]=[],cols:number[]=[];for(let i=0;i<8;i++){if(board.slice(i*8,i*8+8).every(Boolean))rows.push(i);if(Array.from({length:8},(_,j)=>board[j*8+i]).every(Boolean))cols.push(i);}return {rows,cols};}

// Opening blocks are ordinary occupied cells, not scored player placements.
// Seeded segments give early line opportunities; avoid already-complete lines.
export const INITIAL_BLOCKS=12;
export function populateInitialBoard(state:Core,rng:Rng):void{
 const board=state.board;
 if(board.some(c=>c===1))return;
 const transpose=random(rng)<.5,index=(x:number,y:number)=>transpose?x*8+y:y*8+x;
 const usedRows=new Set<number>();
 for(const length of [5,4]){
  const candidates:{row:number;cells:number[]}[]=[];
  for(let y=0;y<8;y++)if(!usedRows.has(y))for(let x=0;x<=8-length;x++){
   const cells=Array.from({length},(_,j)=>index(x+j,y));
   if(cells.some(i=>board[i]!==0))continue;
   const trial=board.slice();for(const i of cells)trial[i]=1;
   const lines=completed(trial);if(!lines.rows.length&&!lines.cols.length)candidates.push({row:y,cells});
  }
  if(candidates.length){const selected=candidates[Math.floor(random(rng)*candidates.length)];usedRows.add(selected.row);for(const i of selected.cells)board[i]=1;}
 }
 for(let n=board.filter(c=>c===1).length;n<INITIAL_BLOCKS;n++){
  const candidates=board.flatMap((c,i)=>c===0?[i]:[]).filter(i=>{
   const y=Math.floor(i/8),x=i%8;
   return board.slice(y*8,y*8+8).filter(Boolean).length<7&&Array.from({length:8},(_,j)=>board[j*8+x]).filter(Boolean).length<7;
  });
  if(!candidates.length)break;
  board[candidates[Math.floor(random(rng)*candidates.length)]]=1;
 }
}

export function occupancy(board:Cell[]):number{return board.filter(Boolean).length/64;}
export function erase(board:Cell[],indices:number[]):number{let n=0;for(const i of indices)if(board[i]===1){board[i]=0;n++;}return n;}
export function nearby(i:number,j:number):boolean{return Math.max(Math.abs(i%8-j%8),Math.abs(Math.floor(i/8)-Math.floor(j/8)))===1;}
export function dense(board:Cell[],count:number):void{for(let k=0;k<count;k++){let best=-1,value=-1;for(let i=0;i<64;i++)if(board[i]===1){let n=0;for(let j=0;j<64;j++)if(board[j]&&nearby(i,j))n++;if(n>value){best=i;value=n;}}if(best<0)break;board[best]=0;}}
export function corner(board:Cell[],count:number):number{const indices=Array.from({length:64},(_,i)=>i).filter(i=>board[i]===1).sort((a,b)=>cornerDistance(a)-cornerDistance(b)||a-b);return erase(board,indices.slice(0,count));}
export function cornerDistance(i:number):number{const x=i%8,y=Math.floor(i/8);return Math.min(x,7-x)+Math.min(y,7-y);}
export function lineIndices(i:number,vertical=false):number[]{return Array.from({length:8},(_,j)=>vertical?j*8+i:i*8+j);}
export function densestLine(board:Cell[],vertical=false):number{let best=-1,n=0;for(let i=0;i<8;i++){const v=lineIndices(i,vertical).filter(j=>board[j]===1).length;if(v>n){best=i;n=v;}}return best;}
export function wave(board:Cell[],extra=false):number{const y=densestLine(board);if(y<0)return 0;let n=erase(board,lineIndices(y));if(extra)n+=erase(board,[...lineIndices(y-1),...lineIndices(y+1)].filter(i=>i>=0&&i<64&&board[i]===1).slice(0,2));return n;}
export function crosses(oldValue:number,newValue:number,step:number):number{return Math.floor(newValue/step)-Math.floor(oldValue/step);}
export function place(state:Core,shape:Shape,x:number,y:number,diverse=false):{state:Core;rows:number[];cols:number[];placement:number;line:number;fixed:number}|null{if(!legal(state.board,shape,x,y))return null;
const s={...state,board:state.board.slice()},b=s.board,L=id=>s.levels[id]||0,V=(id,values)=>values[L(id)-1]||0;
const occ=occupancy(b),size=shape.cells.length,oldCombo=s.combo,oldLines=s.lines,misses=s.misses;
for(const [dx,dy] of shape.cells)b[(y+dy)*8+x+dx]=1;
s.moves++;if(shape.group===2)s.large++;
const {rows,cols}=completed(b),n=rows.length+cols.length;
for(let i=0;i<64;i++)if(rows.includes(Math.floor(i/8))||cols.includes(i%8))b[i]=0;
let fixed=0, line=0, special=0;
const placement=Math.round(size*10*(1+V("SC02",[.3,.6,.9])+(L(["BL01","BL02","BL03"][shape.group])===3?.5:0)));
if(L("SC02")===3&&size>=5)fixed+=20;
if(n){s.lines+=n;s.combo=oldCombo?oldCombo+1:1+L("CB04");s.misses=0;s.maxCombo=Math.max(s.maxCombo,s.combo);s.crossed||=!!(rows.length&&cols.length);
const cap=V("CB05",[2.5,3,3.5])||2,m=Math.min(cap,1+Math.max(0,s.combo-1)*(s.rule==="combo"?.2:.1)*(1+V("CB01",[.2,.35,.5])));
const basic=1+V("SC01",[.3,.5,.7])+(s.character==="mint"?.2:0);
const conditional=1+(n>=2?(L("SC01")===3?.2:0)+V("SC03",[.3,.5,.7])+(n>=3&&L("SC03")===3?.3:0):V("SC04",[.5,.8,1.1]));
const op=1+(s.operation?V("OP02",[.4,.7,1]):0)+(s.rewindBonus?.2:0),pinch=1+(occ>=.75?V("SV01",[.3,.5,.7])+(occ>=.9&&L("SV01")===3?.3:0):0);
line=Math.round(50*n*(n+1)*(s.rule==="combo"?.75:1)*m*basic*conditional*(m>=cap&&L("CB05")===3?1.2:1)*op*pinch);
if(n===1&&L("SC04")===3)fixed+=50;if(!oldCombo&&L("CB04")===3)fixed+=100;if(oldCombo&&misses>=2&&L("CB02")===3)fixed+=100;
fixed+=crosses(oldCombo,s.combo,5)*V("CB03",[150,250,400]);if(L("CB03")===3)fixed+=crosses(oldCombo,s.combo,10)*400;
if(s.character==="sol")fixed+=crosses(oldCombo,s.combo,5)*350;if(s.character==="aqua"&&n>=3)fixed+=300;
if(s.operation&&L("OP02")===3)fixed+=100;if(s.recoveryBonus)fixed+=100;s.operation=s.rewindBonus=s.recoveryBonus=false;
if(L("DS01"))dense(b,n>=2?L("DS01"):L("DS01")===3?1:0);
if(L("DS02"))corner(b,crosses(oldLines,s.lines,5-L("DS02"))*(L("DS02")===3?2:1));
if(L("DS03")&&rows.length&&cols.length){const radius=L("DS03"),targets:number[]=[];for(let i=0;i<64;i++)if(rows.some(ry=>Math.abs(ry-Math.floor(i/8))<=radius)&&cols.some(cx=>Math.abs(cx-i%8)<=radius))targets.push(i);special+=erase(b,targets);if(special&&L("DS03")===3)fixed+=200;}
if(L("DS05"))for(let j=0;j<crosses(oldCombo,s.combo,6-L("DS05"));j++)wave(b,L("DS05")===3);
if(s.character==="rose"){const n=crosses(oldLines,s.lines,5);dense(b,n);fixed+=n*250;}
if(!b.some(Boolean)){s.perfect=true;s.perfectCount++;fixed+=V("SC05",[500,800,1200]);if(L("SC05")===3&&s.perfectCount===1)fixed+=300;}
}else if(s.combo){s.misses++;if(s.misses>2+L("CB02")+(L("CB01")===3?1:0)){s.combo=0;s.misses=0;}}
if(diverse&&L("BL04")===3)fixed+=50;
s.score+=placement+line+fixed;return {state:s,rows,cols,placement,line,fixed};}
export function drawShape(s:Core,selected:Shape[],r:Rng):Shape{const l=s.levels,w=s.stage<=3?[30,55,15]:s.stage<=7?[25,55,20]:[20,55,25];w[0]-=s.difficulty*5;w[2]+=s.difficulty*5;w[0]+=(l.BL01||0)*15;w[1]+=(l.BL02||0)*15;w[2]+=(l.BL03||0)*10;if(occupancy(s.board)>=.5)w[0]+=(l.BL05||0)*15;if(occupancy(s.board)>=.75&&l.BL05===3)w[0]+=20;
const group=pick([0,1,2],w,r),families=[...new Set(SHAPES.filter(p=>p.group===group).map(p=>p.family))],family=pick(families,families.map(f=>selected.some(p=>p.family===f)?[1,.7,.4,.1][l.BL04||0]:1),r);const shapes=SHAPES.filter(p=>p.family===family);return shapes[Math.floor(random(r)*shapes.length)];}
// Verify automatic board changes through a separate 2D-grid implementation.
export function verifyBoard(s:Core,p:Shape,x:number,y:number):{board:Cell[];combo:number;lines:number}|null{
 const grid:Cell[][]=Array.from({length:8},(_,j)=>s.board.slice(j*8,j*8+8));const l=(id:string)=>s.levels[id]||0;
 for(const [dx,dy] of p.cells){const row=grid[y+dy];if(!row||row[x+dx]!==0)return null;row[x+dx]=1;}
 const rows=grid.map((row,j)=>row.every(v=>v!==0)?j:-1).filter(j=>j>=0);
 const cols=Array.from({length:8},(_,i)=>grid.every(row=>row[i]!==0)?i:-1).filter(i=>i>=0);
 for(let j=0;j<8;j++)for(let i=0;i<8;i++)if(rows.includes(j)||cols.includes(i))grid[j][i]=0;
 const n=rows.length+cols.length,combo=n?(s.combo?s.combo+1:1+l('CB04')):s.misses+1>2+l('CB02')+(l('CB01')===3?1:0)?0:s.combo,lines=s.lines+n;
 const cells=()=>grid.flatMap((row,j)=>row.flatMap((v,i)=>v===1?[{x:i,y:j}]:[]));
 const clear=(ps:{x:number;y:number}[])=>{for(const p of ps)if(grid[p.y]?.[p.x]===1)grid[p.y][p.x]=0;};
 const density=(p:{x:number;y:number})=>{let sum=0;for(let j=p.y-1;j<=p.y+1;j++)for(let i=p.x-1;i<=p.x+1;i++)if((i!==p.x||j!==p.y)&&grid[j]?.[i])sum++;return sum;};
 const denseClear=(k:number)=>{for(let i=0;i<k;i++)clear(cells().sort((a,b)=>density(b)-density(a)).slice(0,1));};
 const cornerDist=(p:{x:number;y:number})=>Math.min(p.x,7-p.x)+Math.min(p.y,7-p.y);
 const thresholds=(a:number,b:number,k:number)=>Math.floor(b/k)-Math.floor(a/k);
 if(n){
  if(l('DS01'))denseClear(n>=2?l('DS01'):l('DS01')===3?1:0);
  if(l('DS02'))clear(cells().sort((a,b)=>cornerDist(a)-cornerDist(b)).slice(0,thresholds(s.lines,lines,5-l('DS02'))*(l('DS02')===3?2:1)));
  if(l('DS03'))clear(cells().filter(p=>rows.some(j=>Math.abs(j-p.y)<=l('DS03'))&&cols.some(i=>Math.abs(i-p.x)<=l('DS03'))));
  if(l('DS05'))for(let i=0;i<thresholds(s.combo,combo,6-l('DS05'));i++){const counts=grid.map((row,y)=>({y,n:row.filter(v=>v===1).length})).sort((a,b)=>b.n-a.n);const y=counts[0].y;if(!counts[0].n)break;clear(cells().filter(p=>p.y===y));if(l('DS05')===3)clear(cells().filter(p=>Math.abs(p.y-y)===1).slice(0,2));}
  if(s.character==='rose')denseClear(thresholds(s.lines,lines,5));
 }
 return {board:grid.flat(),combo,lines};
}
export function replay(s:Core,pieces:Shape[],moves:Move[]):boolean{
 let q={...s,board:s.board.slice()};const used=new Set<number>();
 for(const m of moves){if(used.has(m.slot)||!pieces[m.slot])return false;const p=pieces[m.slot],v=verifyBoard(q,p,m.x,m.y),result=place(q,p,m.x,m.y);
 if(!v||!result||v.combo!==result.state.combo||v.lines!==result.state.lines||v.board.some((x,i)=>x!==result.state.board[i]))return false;
 q=result.state;used.add(m.slot);}return used.size===pieces.length;
}
export type SearchResult={status:'ok';moves:Move[]}|{status:'budget'|'none'};
export function findOrder(s:Core,pieces:Shape[],limit=480):SearchResult{
 let branches=0,exhausted=false;
 const dfs=(q:Core,slots:number[],moves:Move[]):Move[]|null=>{if(!slots.length)return moves;
 const options=slots.map(slot=>({slot,positions:positions(q.board,pieces[slot])})).sort((a,b)=>a.positions.length-b.positions.length);
 for(const opt of options){for(const pos of opt.positions){if(++branches>limit){exhausted=true;return null;}const next=place(q,pieces[opt.slot],pos.x,pos.y)!;const found=dfs(next.state,slots.filter(i=>i!==opt.slot),[...moves,{slot:opt.slot,...pos}]);if(found)return found;if(exhausted)return null;}}return null;};
 const moves=dfs(s,pieces.map((_,i)=>i),[]);return moves?{status:'ok',moves}:exhausted?{status:'budget'}:{status:'none'};
}
export type Generation={status:'ok';pieces:Shape[];moves:Move[]}|{status:'invalid'|'budget'};
export function reroll(s:Core,count:number,r:Rng,held:Shape|null=null,accept:(pieces:Shape[])=>boolean=()=>true):Generation{
 if(!Number.isInteger(count)||count<1||count>3||(held&&count<2))return {status:'invalid'};
 for(let a=0;a<=8;a++){const pieces:Shape[]=held?[held]:[];while(pieces.length<count)pieces.push(a===8?SHAPES[0]:drawShape(s,pieces,r));if(!accept(pieces))continue;const result=findOrder(s,pieces);if(result.status==='ok'&&replay(s,pieces,result.moves))return {status:'ok',pieces,moves:result.moves};}
 return {status:'budget'};
}
export function generate(s:Core,count:number,r:Rng,held:Shape|null=null):{status:'ok';pieces:Shape[];moves:Move[]}|{status:'invalid'|'budget'}{if(!Number.isInteger(count)||count<1||count>3)return {status:"invalid"};for(let attempt=0;attempt<=8;attempt++){let q=s,pieces:Shape[]=[],moves:Move[]=[];const fixed=held;
for(let slot=0;slot<count;slot++){const p=slot===0&&fixed?fixed:attempt===8?SHAPES[0]:drawShape(s,pieces,r);const ps=positions(q.board,p);if(!ps.length)break;const pos=attempt===8?ps[0]:ps[Math.floor(random(r)*ps.length)];pieces.push(p);moves.push({slot,...pos});q=place(q,p,pos.x,pos.y)!.state;}
if(pieces.length===count&&replay(s,pieces,moves))return {status:"ok",pieces,moves};}return {status:"budget"};}
export function target(stage:number,difficulty:number):number{return Math.round([1000,1600,2200,3000,3800,4600,5600,6600,7800,9500][stage-1]*[1,1.2,1.45,1.75][difficulty]/10)*10;}
export function grace(s:Core):number{return 2+(s.levels.CB02||0)+(s.levels.CB01===3?1:0);}
