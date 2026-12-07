import {describe,it,expect} from 'vitest';
import {blank,newRun,startStage,play,act,selectRoute,chooseReward,manualOptions,remaining,settle,clone,stageState} from '../src/run';
import {abilities,characters} from '../src/content';
import {SHAPES,positions,initial,generate,replay,reroll,place,target,populateInitialBoard,completed,INITIAL_BLOCKS} from '../src/core';
import {valid} from '../src/storage';
function start(char='mint'){const s=blank();expect(newRun(s,char,0,123,'run')).toBe(true);expect(startStage(s)).toBe(true);return s;}
describe('run',()=>{
 it('all initial characters and 30 ability definitions',()=>{expect(abilities.length).toBe(30);expect(abilities.filter(a=>a.active).length).toBe(6);expect(abilities.filter(a=>a.unlock).length).toBe(6);for(const c of characters){const s=start(c.id);expect(s.run!.stage.core.levels[c.initial]).toBe(1);expect(valid(s)).toBe(true);}});
 it('stage clears before limit loss; rewards stable and route requires choice',()=>{const s=start(),r=s.run!;r.stage.core.board.fill(0);r.stage.core.stage=2;r.stage.core.score=target(2,0)-10;r.stage.pieces=[SHAPES[0]];expect(play(s,0,0,0)).toBe(true);expect(r.phase).toBe('reward');const copy=clone(s);expect(copy.run!.rewards).toEqual(r.rewards);expect(new Set(r.rewards).size).toBe(r.rewards.length);expect(chooseReward(s,r.rewards[0])).toBe(true);expect(r.phase).toBe('route');expect(selectRoute(s,'obstacle')).toBe(true);expect(r.stage.core.board.filter(v=>v===2).length).toBe(4);r.stage=stageState(7,0,'limit','mint',{},r.stage.rng);r.phase='play';r.stage.core.moves=44;r.stage.core.score=target(7,0)-10;r.stage.pieces=[SHAPES[0]];expect(play(s,0,0,0)).toBe(true);expect(r.phase).toBe('reward');});
 it('limit reduces next set and loses without rescue at zero',()=>{const s=start(),r=s.run!;r.stage=stageState(7,0,'limit','mint',{SV03:3},r.stage.rng);r.stage.core.moves=43;settle(s);expect(r.stage.pieces.length).toBe(2);expect(remaining(r)).toBe(2);r.stage.core.moves=45;settle(s);expect(r.outcome).toBe('lose');expect(s.progress.history.length).toBe(1);});
 it('rewind restores board, score, piece, random state, charges not restored',()=>{const s=start(),r=s.run!;r.stage.core.levels.SV04=3;r.stage.charges.SV04=3;const old=clone(r.stage);const p=r.stage.pieces[0]!,m=positions(r.stage.core.board,p)[0];expect(play(s,0,m.x,m.y)).toBe(true);expect(act(s,{id:'SV04'})).toBe(true);expect(r.stage.core.board).toEqual(old.core.board);expect(r.stage.core.score).toBe(old.core.score);expect(r.stage.rng).toEqual(old.rng);expect(r.stage.pieces).toEqual(old.pieces);expect(r.stage.charges.SV04).toBe(2);expect(r.stage.core.rewindBonus).toBe(true);expect(act(s,{id:'SV04'})).toBe(false);});
 it('obstacles immune to active effects, failed input does not consume charges',()=>{const s=start(),r=s.run!;r.stage.core.board.fill(0);r.stage.core.board[0]=2;r.stage.core.board[1]=1;r.stage.core.levels.SV02=3;r.stage.charges.SV02=3;expect(act(s,{id:'SV02',x:0,y:0})).toBe(false);expect(r.stage.charges.SV02).toBe(3);expect(act(s,{id:'SV02',x:1,y:0})).toBe(true);expect(r.stage.core.board[0]).toBe(2);expect(r.stage.core.board[1]).toBe(0);});
 it('save rejects invalid versions, shapes, ids and revisions',()=>{const s=start();expect(valid(s)).toBe(true);expect(valid({...s,version:2})).toBe(false);const bad=clone(s);bad.run!.stage.core.board[0]=9 as never;expect(valid(bad)).toBe(false);bad.run!.stage.core.board[0]=0;bad.run!.stage.pieces[0]={family:'wrong',group:0,cells:[[0,0]]};expect(valid(bad)).toBe(false);});
 it('final stage unlocks difficulty and history once',()=>{const s=start(),r=s.run!;r.stage.core.stage=10;r.stage.core.score=target(10,0);settle(s);expect(r.outcome).toBe('clear');expect(s.progress.difficulty).toBe(1);settle(s);expect(s.progress.history.length).toBe(1);});
});
describe('generation',()=>{
 it('independent replay for 1000 sets per difficulty and rule',()=>{for(let d=0;d<4;d++)for(const rule of ['normal','obstacle','limit','combo'] as const){let count=0;for(let seed=1;seed<=200;seed++){let s=initial(rule==='obstacle'?5:7,d,rule,'rose',{DS01:3,DS02:3,DS03:3,DS05:3,BL05:3});const rng={seed};for(let i=0;i<5;i++){const n=rule==='limit'?(i%3)+1:3;const g=generate(s,n,rng);expect(g.status).toBe('ok');if(g.status!=='ok')throw Error('generation failed');expect(replay(s,g.pieces,g.moves)).toBe(true);count++;for(const m of g.moves)s=place(s,g.pieces[m.slot],m.x,m.y)!.state;}}expect(count).toBe(1000);}},60000);
 it('held piece is retained and independently verified',()=>{const s=initial(5,3,'obstacle','rose',{DS01:3});const g=reroll(s,3,{seed:123},SHAPES[0]);expect(g.status).toBe('ok');if(g.status==='ok'){expect(g.pieces[0]).toEqual(SHAPES[0]);expect(replay(s,g.pieces,g.moves)).toBe(true);}});
});

describe('reroll validation',()=>{
 it('rejects unchanged candidates within the same bounded budget',()=>{const s=initial(1,0,'normal','mint',{}),rng={seed:123};let checked=0;const g=reroll(s,1,rng,null,()=>{checked++;return false;});expect(g.status).toBe('budget');expect(checked).toBe(9);expect(rng.seed).not.toBe(123);});
 it('cannot consume charges for an identical hand in the only available cell',()=>{const s=start('iris'),r=s.run!;r.stage.core.board.fill(1);r.stage.core.board[0]=0;r.stage.pieces=[SHAPES[0]];const before=clone(r.stage);expect(act(s,{id:'IRIS'})).toBe(true);expect(r.stage.pieces).toEqual(before.pieces);expect(r.stage.charges.IRIS).toBe(before.charges.IRIS);expect(r.stage.failed).toContain('IRIS');expect(r.stage.rng.seed).not.toBe(before.rng.seed);expect(act(s,{id:'IRIS'})).toBe(false);});
 it('rejects unknown character and invalid RNG inputs without modifying save',()=>{const s=blank(),before=clone(s);expect(newRun(s,'invalid',0,1,'x')).toBe(false);expect(newRun(s,'mint',0,-1,'x')).toBe(false);expect(s).toEqual(before);});
});

describe('save compatibility and reward slots',()=>{
 it('accepts legacy RNG state and rejects unknown algorithm versions',()=>{const s=start();expect(s.run!.stage.rng.algorithm).toBe(1);expect(s.run!.rewardRng.algorithm).toBe(1);const old=clone(s);delete old.run!.stage.rng.algorithm;delete old.run!.rewardRng.algorithm;expect(valid(old)).toBe(true);const bad=clone(s);(bad.run!.stage.rng as {algorithm?:number}).algorithm=2;expect(valid(bad)).toBe(false);});
 it('uses related rewards when all owned abilities are already maxed',()=>{for(let seed=1;seed<=100;seed++){const s=start(),r=s.run!;r.stage.core.levels.SC01=3;r.rewardRng.seed=seed;r.stage.core.score=target(1,0);settle(s);expect(r.rewards.length).toBe(3);expect(r.rewards).not.toContain('SC01');expect(abilities.find(a=>a.id===r.rewards[0])!.tags.some(t=>['line','placement','multi'].includes(t))).toBe(true);expect(new Set(r.rewards).size).toBe(3);}});
});

describe('pre-filled stage openings',()=>{
 it('all 10 stages and 4 difficulties retain obstacles, have 12 normal cells and a replayable first set',()=>{
  let count=0;for(let stage=1;stage<=10;stage++)for(let d=0;d<4;d++)for(const rule of (stage===3?['normal','obstacle']:stage===5?['obstacle']:stage===7?['limit','combo']:stage===10?['combo']:['normal']) as ('normal'|'obstacle'|'limit'|'combo')[])for(let seed=1;seed<=100;seed++){
   const s=initial(stage,d,rule,'mint',{SC01:1}),obstacles=s.board.map((c,i)=>c===2?i:-1).filter(i=>i>=0),rng={seed};
   populateInitialBoard(s,rng);
   expect(s.board.filter(c=>c===1).length).toBe(INITIAL_BLOCKS);expect(s.board.map((c,i)=>c===2?i:-1).filter(i=>i>=0)).toEqual(obstacles);
   expect(completed(s.board)).toEqual({rows:[],cols:[]});expect([s.score,s.moves,s.lines,s.combo,s.large]).toEqual([0,0,0,0,0]);
   const copy=initial(stage,d,rule,'mint',{SC01:1}),again={seed};populateInitialBoard(copy,again);expect(copy.board).toEqual(s.board);expect(again).toEqual(rng);
   const g=generate(s,3,rng);expect(g.status).toBe('ok');if(g.status!=='ok')throw Error('unverified initial set');expect(replay(s,g.pieces,g.moves)).toBe(true);count++;
  }expect(count).toBe(4800);
 },60000);
 it('persists the opening without reseeding on subsequent start calls or reload',()=>{
  const s=blank();newRun(s,'mint',0,456,'opening');const before=clone(s);expect(s.run!.stage.core.board.filter(Boolean).length).toBe(0);
  expect(startStage(s)).toBe(true);expect(s.run!.stage.core.board.filter(c=>c===1).length).toBe(12);expect(valid(s)).toBe(true);
  const saved=clone(s);expect(startStage(s)).toBe(false);expect(s).toEqual(saved);expect(startStage(before)).toBe(true);expect(before.run!.stage).toEqual(saved.run!.stage);
 });
});
