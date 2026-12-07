import {describe,it,expect} from 'vitest';
import {initial,place,SHAPES,grace,drawShape,random,positions,target} from '../src/core';
import type {Core,Levels} from '../src/core';
import {blank,newRun,startStage,stageState,act,settle,abandon,play,chooseReward,selectRoute} from '../src/run';
import {valid} from '../src/storage';
import {abilities} from '../src/content';
const single=SHAPES[0], square=SHAPES.find(p=>p.cells.length===9)!;
function row(levels:Levels={},combo=0){const s=initial(1,0,'normal','iris',levels);for(let x=1;x<8;x++)s.board[x]=1;s.combo=combo;return s;}
function cross(levels:Levels={}){const s=row(levels);for(let y=1;y<8;y++)s.board[y*8]=1;return s;}
function result(s:Core){return place(s,single,0,0)!;}
function game(levels:Levels){const s=blank();newRun(s,'mint',0,98765,'test');s.run!.stage=stageState(1,0,'normal','mint',{SC01:1,...levels},{seed:98765});s.run!.phase='play';s.run!.stage.pieces=[SHAPES[1],square,SHAPES[0]];return s;}
describe('passive ability level boundaries',()=>{
 for(const l of [1,2,3]){
  it('score and combo Lv.'+l,()=>{
   expect(result(row({SC01:l})).line).toBe([130,150,170][l-1]);
   expect(result(cross({SC01:l})).line).toBe([390,450,612][l-1]);
   const p=place(initial(1,0,'normal','iris',{SC02:l}),square,0,0)!;expect(p.placement).toBe([117,144,171][l-1]);expect(p.fixed).toBe(l===3?20:0);
   expect(result(cross({SC03:l})).line).toBe([390,450,510][l-1]);
   expect(result(row({SC04:l})).line).toBe([150,180,210][l-1]);expect(result(row({SC04:l})).fixed).toBe(l===3?50:0);
   expect(result(row({SC05:l})).fixed).toBe([500,800,1500][l-1]);
   expect(result(row({CB01:l},4)).line).toBe([148,154,160][l-1]);expect(grace(row({CB01:l}))).toBe(l===3?3:2);
   const keep=row({CB02:l},4);keep.misses=2+l;expect(place(keep,single,0,1)!.state.combo).toBe(0);keep.misses=2+l-1;expect(place(keep,single,0,1)!.state.combo).toBe(4);expect(result(keep).fixed).toBe(l===3?100:0);
   expect(result(row({CB03:l},4)).fixed).toBe([150,250,400][l-1]);expect(result(row({CB03:l},9)).fixed).toBe([150,250,800][l-1]);
   expect(result(row({CB04:l})).state.combo).toBe(l+1);expect(result(row({CB04:l})).fixed).toBe(l===3?100:0);
   expect(result(row({CB05:l},39)).line).toBe([250,300,420][l-1]);
   const op=row({OP02:l});op.operation=true;expect(result(op).line).toBe([140,170,200][l-1]);expect(result(op).fixed).toBe(l===3?100:0);expect(result(op).state.operation).toBe(false);
   const pinch=initial(1,0,'normal','iris',{SV01:l});for(let y=0;y<8;y++)for(let x=0;x<8;x++)if(x!==y&&x!==(y+1)%8)pinch.board[y*8+x]=1;pinch.board[1]=1;pinch.board[11]=0;expect(pinch.board.filter(Boolean).length).toBe(48);expect(result(pinch).line).toBe([130,150,170][l-1]);
  });
  it('special clear Lv.'+l,()=>{
   const d1=cross({DS01:l});for(const i of [9,18,27])d1.board[i]=1;expect(result(d1).state.board.filter(Boolean).length).toBe(3-l);
   const d2=row({DS02:l});d2.lines=4-l;d2.board[9]=1;d2.board[63]=1;expect(result(d2).state.board.filter(Boolean).length).toBe(l===3?0:1);
   const d3=cross({DS03:l});for(const i of [9,18,27,36])d3.board[i]=1;expect(result(d3).state.board.filter(Boolean).length).toBe(4-l);expect(result(d3).fixed).toBe(l===3?200:0);
   const d5=row({DS05:l},5-l);for(const i of [24,25,26,32,33])d5.board[i]=1;expect(result(d5).state.board.filter(Boolean).length).toBe(l===3?0:2);
  });
  it('draw weight and placement bonus Lv.'+l,()=>{
   for(const [id,group,amount] of [['BL01',0,15],['BL02',1,15],['BL03',2,10],['BL05',0,15]] as const){
    const s=initial(1,0,'normal','iris',{[id]:l});
    if(id==='BL05')for(let i=0;i<48;i++)s.board[i]=1;
    const w=[30,55,15];w[group]+=amount*l+(id==='BL05'&&l===3?20:0);
    for(let i=1;i<=100;i++){const seed=(i*2654435761)>>>0;let x=random({seed})*(w[0]+w[1]+w[2]);const expected=x<w[0]?0:x<w[0]+w[1]?1:2;expect(drawShape(s,[],{seed}).group).toBe(expected);}
    if(id!=='BL05'){const shape=SHAPES.find(p=>p.group===group)!;expect(place(initial(1,0,'normal','iris',{[id]:l}),shape,0,0)!.placement).toBe(shape.cells.length*(l===3?15:10));}
   }
   const varied=initial(1,0,'normal','iris',{BL04:l});let repeats=0;
   for(let i=1;i<=300;i++){const p=drawShape(varied,[single],{seed:(i*2654435761)>>>0});if(p.family==='single')repeats++;}
   expect(repeats).toBeLessThan(50);expect(place(varied,single,0,0,true)!.fixed).toBe(l===3?50:0);
  });
  it('manual and automatic ability uses Lv.'+l,()=>{
   const rot=game({OP01:l}),rs=rot.run!.stage;expect(act(rot,{id:'OP01',slot:0})).toBe(true);expect(rs.charges.OP01).toBe(l===3?3:l-1);expect(rs.freeRotation).toBe(false);
   const morph=game({OP04:l}),ms=morph.run!.stage;expect(act(morph,{id:'OP04',slot:1,morph:l===3?'horizontal':'single'})).toBe(true);expect(ms.pieces[1]!.cells.length).toBe(l===3?2:1);expect(ms.charges.OP04).toBe(l-1);
   const roll=game({OP03:l}),rr=roll.run!.stage;expect(act(roll,{id:'OP03',hold:l===3?2:undefined})).toBe(true);expect(rr.charges.OP03).toBe(l-1);if(l===3)expect(rr.pieces[2]).toEqual(single);
   const bomb=game({DS04:l}),bs=bomb.run!.stage;for(const i of [0,1,8,9,18,19,26])bs.core.board[i]=1;expect(act(bomb,{id:'DS04',x:0,y:0})).toBe(true);expect(bs.charges.DS04).toBe(l===3?1:0);expect(bs.core.board.filter(Boolean).length).toBe([3,2,0][l-1]);
   const erase=game({SV02:l}),es=erase.run!.stage;es.core.board[0]=es.core.board[1]=1;expect(act(erase,{id:'SV02',x:0,y:0})).toBe(true);expect(es.charges.SV02).toBe(l-1);expect(es.core.board[1]).toBe(l===3?0:1);
   const rewind=game({SV04:l}),rw=rewind.run!,p=rw.stage.pieces[0]!,m=positions(rw.stage.core.board,p)[0];expect(play(rewind,0,m.x,m.y)).toBe(true);expect(act(rewind,{id:'SV04'})).toBe(true);expect(rw.stage.charges.SV04).toBe(l-1);expect(rw.stage.core.rewindBonus).toBe(l===3);
   const charge=game({OP05:l,OP01:1,SV02:1});charge.run!.phase='start';charge.run!.stage.pieces=[];expect(startStage(charge,l===3?['OP01','SV02']:['OP01'])).toBe(true);expect(charge.run!.stage.charges.OP01).toBe(1+l);expect(charge.run!.stage.charges.SV02).toBe(l===3?2:1);
   const rescue=game({SV03:l});const rr2=rescue.run!;rr2.stage.pieces=[square];for(let i=0;i<64;i++)rr2.stage.core.board[i]=i%9===0?0:1;settle(rescue);expect(rr2.stage.charges.SV03).toBe(l-1);expect(rr2.stage.core.recoveryBonus).toBe(l===3);
   const last=game({SV05:l});const lr=last.run!;lr.stage.pieces=[square];for(let i=0;i<64;i++)lr.stage.core.board[i]=i%9===0?0:1;settle(last);expect(lr.stage.charges.SV05).toBe(0);expect(lr.stage.core.board.filter(Boolean).length).toBeLessThanOrEqual(56-l*7);
  });
 }
 it('all stages can advance with rewards, routes and final unlock',()=>{
  const s=blank();newRun(s,'mint',0,42,'run');let rewardCount=0;
  for(let stage=1;stage<=10;stage++){const r=s.run!,levels=r.stage.core.levels,l=levels.OP05||0,choices=abilities.filter(a=>a.active&&levels[a.id]).map(a=>a.id);expect(startStage(s,l?choices.slice(0,l===3?2:1):[])).toBe(true);expect(r.stage.core.stage).toBe(stage);r.stage.core.score=target(stage,0);settle(s);expect(valid(s)).toBe(true);if(stage<10){expect(r.phase).toBe('reward');expect(chooseReward(s,r.rewards[0])).toBe(true);rewardCount++;if(stage===2||stage===6)expect(selectRoute(s,stage===2?'obstacle':'limit')).toBe(true);}}
  expect(rewardCount).toBe(9);expect(s.run!.outcome).toBe('clear');expect(s.progress.difficulty).toBe(1);expect(s.progress.unlocked).toContain('SV05');
 });
 it('abandon from a reward screen is a valid saved result',()=>{
  const s=blank();newRun(s,'mint',0,42,'run');startStage(s);s.run!.stage.core.score=target(1,0);settle(s);abandon(s);expect(s.run!.outcome).toBe('abandon');expect(valid(s)).toBe(true);
 });
});

it('tuned innate bonuses trigger once per crossed threshold',()=>{const sol=row({},4);sol.character='sol';expect(result(sol).fixed).toBe(350);const rose=row({});rose.character='rose';rose.lines=4;rose.board[20]=1;const p=result(rose);expect(p.fixed).toBe(250);expect(p.state.board[20]).toBe(0);const early=row({});early.character='rose';early.lines=3;expect(result(early).fixed).toBe(0);});
