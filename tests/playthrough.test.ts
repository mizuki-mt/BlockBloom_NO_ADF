import {describe,it,expect} from 'vitest';
import {blank,newRun,startStage,selectRoute,chooseReward,play,act,autoRescue,manualOptions} from '../src/run';
import {positions,place,target,generate,initial,reroll,replay} from '../src/core';
import type {Core} from '../src/core';
import {abilities,characters} from '../src/content';
import {valid} from '../src/storage';
function value(s:Core){const b=s.board;let potential=0,holes=0;
 for(let i=0;i<8;i++){let row=0,col=0;for(let j=0;j<8;j++){row+=b[i*8+j]?1:0;col+=b[j*8+i]?1:0;}potential+=row*row+col*col;}
 for(let i=0;i<64;i++)if(!b[i]){const x=i%8,y=i>>3;const n=[y===0||b[i-8],y===7||b[i+8],x===0||b[i-1],x===7||b[i+1]].filter(Boolean).length;if(n>=3)holes+=n===4?3:1;}
 return s.score+potential*.95-b.filter(Boolean).length*3-holes*8+s.combo*18;
}
describe('simulation',()=>{
 it('fixed-seed gameplay across characters and difficulties',()=>{
  const cases=characters.flatMap(c=>[0,1,2,3].flatMap(d=>[8675309,12345,987654321,314159265].map((seed,i)=>({char:c.id,difficulty:d,seed,route:i}))));const reports:{character:string;difficulty:number;seed:number;route:number;outcome:string|null;stage:number;score:number;moves:number;rescues:number}[]=[];
  for(const {char,difficulty,seed,route} of cases){const s=blank();s.progress.difficulty=difficulty;newRun(s,char,difficulty,seed,'sim-'+char+'-'+difficulty+'-'+seed);const r=s.run!;let moves=0,steps=0,rescues=0;
   while(r.phase!=='result'&&steps++<1600){
    if(r.phase==='start'){const l=r.stage.core.levels.OP05||0;const choices=abilities.filter(a=>a.active&&r.stage.core.levels[a.id]).map(a=>a.id);expect(startStage(s,l?choices.slice(0,l===3?2:1):[])).toBe(true);}
    else if(r.phase==='reward'){const preferred=['SC01','SC03','CB01','SC02','CB02','DS01','SV02','BL01','OP03'];const id=r.rewards.slice().sort((a,b)=>(preferred.includes(a)?preferred.indexOf(a):99)-(preferred.includes(b)?preferred.indexOf(b):99))[0];expect(chooseReward(s,id)).toBe(true);}
    else if(r.phase==='route')expect(selectRoute(s,r.stage.core.stage===2?(route%2?'obstacle':'normal'):(route>=2?'limit':'combo'))).toBe(true);
    else if(r.phase==='play'){const st=r.stage;let best:{slot:number;x:number;y:number;v:number}|null=null;for(let slot=0;slot<st.pieces.length;slot++){const p=st.pieces[slot];if(!p)continue;for(const m of positions(st.core.board,p)){const q=place(st.core,p,m.x,m.y)!.state;const others=st.pieces.filter((x,i)=>x&&i!==slot);const stuck=others.length&&!others.some(p=>positions(q.board,p!).length);const v=value(q)-(stuck&&q.score<target(q.stage,q.difficulty)?10000:0);if(!best||v>best.v)best={slot,...m,v};}}
     expect(best).not.toBeNull();if(!best)break;expect(play(s,best.slot,best.x,best.y)).toBe(true);moves++;}
    else if(r.phase==='rescue'){rescues++;const options=manualOptions(r),st=r.stage;let used=false;for(const id of options){if(id==='OP03'||id==='IRIS'||id==='SV04'){used=act(s,{id});}else if(id==='DS04'||id==='SV02'){const i=st.core.board.indexOf(1);if(i>=0)used=act(s,{id,x:i%8,y:i>>3});}else{for(let slot=0;slot<st.pieces.length&&!used;slot++)used=act(s,{id,slot});}if(used)break;}if(!used)autoRescue(s);}
    else break;
    expect(valid(s)).toBe(true);
   }
   expect(steps).toBeLessThan(1600);expect(r.phase).not.toBe('error');reports.push({character:char,difficulty,seed,route,outcome:r.outcome,stage:r.stage.core.stage,score:r.total,moves,rescues});
  }expect(reports).toHaveLength(80);const summarize=(rows:typeof reports)=>({runs:rows.length,clears:rows.filter(x=>x.outcome==='clear').length,averageStage:Math.round(rows.reduce((a,b)=>a+b.stage,0)/rows.length*100)/100,clearMoves:rows.filter(x=>x.outcome==='clear').map(x=>x.moves),rescues:rows.reduce((a,b)=>a+b.rescues,0)});console.log('BALANCE '+JSON.stringify({overall:summarize(reports),characters:characters.map(c=>({id:c.id,...summarize(reports.filter(x=>x.character===c.id))})),difficulties:[0,1,2,3].map(d=>({difficulty:d,...summarize(reports.filter(x=>x.difficulty===d))})),routes:[0,1,2,3].map(route=>({route,...summarize(reports.filter(x=>x.route===route))}))}));
 },120000);
 it('measure generation p95 on fixed initial and progressed boards',()=>{const times:number[]=[];for(let d=0;d<4;d++)for(let seed=1;seed<=250;seed++){let s=initial(5,d,'obstacle','rose',{DS01:3,DS02:3,DS05:3});const rng={seed};for(let i=0;i<4;i++){const t=performance.now(),g=generate(s,3,rng);times.push(performance.now()-t);expect(g.status).toBe('ok');if(g.status!=='ok')break;for(const m of g.moves)s=place(s,g.pieces[m.slot],m.x,m.y)!.state;}}times.sort((a,b)=>a-b);console.log('GENERATION '+JSON.stringify({samples:times.length,p95Ms:times[Math.ceil(times.length*.95)-1],maxMs:times.at(-1)}));},60000);
 it('bounded reroll performance and independent replay on progressed boards',()=>{const times:number[]=[];let success=0;for(let d=0;d<4;d++)for(let seed=1;seed<=100;seed++){let s=initial(5,d,'obstacle','rose',{DS01:3,DS02:3,DS05:3});const rng={seed};for(let i=0;i<4;i++){const t=performance.now(),g=reroll(s,3,rng);times.push(performance.now()-t);if(g.status!=='ok')break;expect(replay(s,g.pieces,g.moves)).toBe(true);success++;for(const m of g.moves)s=place(s,g.pieces[m.slot],m.x,m.y)!.state;}}times.sort((a,b)=>a-b);expect(times.length).toBeGreaterThanOrEqual(400);console.log('REROLL '+JSON.stringify({samples:times.length,success,p95Ms:times[Math.ceil(times.length*.95)-1],maxMs:times.at(-1)}));},60000);
});
