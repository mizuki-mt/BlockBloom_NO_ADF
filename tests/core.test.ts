import {describe,it,expect} from 'vitest';
import {SHAPES,initial,place,generate,replay,legal,rotate,target} from '../src/core';
describe('core',()=>{
 it('33 orientations in 14 families',()=>{expect(SHAPES.length).toBe(33);expect(new Set(SHAPES.map(s=>s.family)).size).toBe(14);expect([0,1,2].map(g=>SHAPES.filter(s=>s.group===g).length)).toEqual([3,25,5]);});
 it('cross clears union and scores once',()=>{const s=initial(1,0,'normal','mint',{SC01:1});for(let i=0;i<8;i++)if(i!==3)s.board[i]=1;for(let i=1;i<8;i++)s.board[i*8+3]=1;s.combo=4;const p=place(s,SHAPES[0],3,0)!;expect(p.state.score).toBe(640);expect(p.state.board.every(v=>v===0)).toBe(true);expect(p.state.combo).toBe(5);expect(s.board[0]).toBe(1);});
 it('invalid placement leaves state unchanged',()=>{const s=initial(5,0,'obstacle','mint',{});expect(legal(s.board,SHAPES[0],2,2)).toBe(false);expect(place(s,SHAPES[0],-1,0)).toBeNull();expect(s.score).toBe(0);});
 it('combo breaks on third non-clear',()=>{let s=initial(1,0,'normal','mint',{});s.combo=4;for(let i=0;i<3;i++){s=place(s,SHAPES[0],i,0)!.state;expect(s.combo).toBe(i===2?0:4);}});
 it('target and rotation',()=>{expect(target(10,3)).toBe(16630);expect(rotate(rotate(rotate(rotate(SHAPES[4]))))).toEqual(SHAPES[4]);});
 it('verified generated sets',()=>{for(let d=0;d<4;d++)for(const rule of ['normal','obstacle','limit','combo'] as const)for(let i=1;i<=100;i++){let s=initial(rule==='obstacle'?5:7,d,rule,'rose',{DS01:3,DS02:3,DS03:2,DS05:3,BL05:3});const rng={seed:i};for(let k=0;k<6;k++){const g=generate(s,3,rng);if(g.status!=='ok')break;expect(replay(s,g.pieces,g.moves)).toBe(true);for(const m of g.moves)s=place(s,g.pieces[m.slot],m.x,m.y)!.state;}}});
});
