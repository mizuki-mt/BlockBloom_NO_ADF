import {initial,populateInitialBoard,generate,reroll,place,positions,rotate,legal,target,pick,erase,wave,densestLine,lineIndices,SHAPES} from './core';
import type {Core,Shape,Rule,Rng,Levels} from './core';
import {abilities,ability,character,characters} from './content';
export type Phase='start'|'play'|'reward'|'route'|'rescue'|'error'|'result';
export type Progress={unlocked:string[];difficulty:number;large:number;history:Result[];reduced:boolean};
export type Result={id:string;outcome:'clear'|'lose'|'abandon';stage:number;score:number;seconds:number;character:string;difficulty:number;maxCombo:number;levels:Levels;unlocked:string[]};
export type StageState={core:Core;pieces:(Shape|null)[];rng:Rng;charges:Levels;freeRotation:boolean;diverse:boolean;manual:number;failed:string[]};
export type Run={id:string;phase:Phase;stage:StageState;rewardRng:Rng;pool:string[];rewards:string[];total:number;maxCombo:number;manualTotal:number;seconds:number;undo:StageState|null;outcome:Result['outcome']|null;newUnlocks:string[];recharge:string[]};
export type Save={version:1;revision:number;progress:Progress;run:Run|null};
export const blank=():Save=>({version:1,revision:0,progress:{unlocked:[],difficulty:0,large:0,history:[],reduced:false},run:null});
export const clone=<T>(s:T):T=>JSON.parse(JSON.stringify(s));
export const TURN_LIMIT=60;
export const remaining=(r:Run)=>r.stage.core.rule==='limit'?TURN_LIMIT-r.stage.core.moves:Infinity;
const stageRule=(stage:number):Rule=>stage===5?'obstacle':stage===10?'combo':'normal';
const level=(r:Run,id:string)=>r.stage.core.levels[id]||0;
const available=(r:Run,id:string)=>(r.stage.charges[id]||0)>0||(id==='OP01'&&r.stage.freeRotation);
export function stageState(stage:number,difficulty:number,rule:Rule,char:string,levels:Levels,rng:Rng):StageState{
 const charges:Levels={};for(const a of abilities)if(a.active||a.id==='SV03'||a.id==='SV05'){const l=levels[a.id]||0;if(l)charges[a.id]=a.id==='DS04'?(l===3?2:1):a.id==='SV05'?1:l;}
 if(char==='iris')charges.IRIS=1;
 return {core:initial(stage,difficulty,rule,char,levels),pieces:[],rng:{...rng,algorithm:1},charges,freeRotation:levels.OP01===3,diverse:false,manual:0,failed:[]};
}
export function newRun(save:Save,char:string,difficulty:number,seed:number,id:string):boolean{
 if(!characters.some(c=>c.id===char)||!Number.isInteger(seed)||seed<0||seed>0xffffffff||!id||difficulty<0||difficulty>save.progress.difficulty||!Number.isInteger(difficulty))return false;
 const levels={[character(char).initial]:1};
 save.run={id,phase:'start',stage:stageState(1,difficulty,'normal',char,levels,{seed}),rewardRng:{seed:(seed^0x9e3779b9)>>>0,algorithm:1},pool:abilities.filter(a=>!a.unlock||save.progress.unlocked.includes(a.id)).map(a=>a.id),rewards:[],total:0,maxCombo:0,manualTotal:0,seconds:0,undo:null,outcome:null,newUnlocks:[],recharge:[]};
 return true;
}
function setPieces(r:Run,count:number,held:Shape|null=null,redraw=false,holdSlot=-1):boolean{
 const s=r.stage,slots=s.pieces.flatMap((p,i)=>p?[i]:[]);
 const distribute=(pieces:Shape[])=>{if(!redraw||slots.length!==count)return pieces.slice();const pending=pieces.slice(),next=s.pieces.slice();if(held&&slots.includes(holdSlot))next[holdSlot]=pending.shift()!;for(const i of slots)if(!(held&&i===holdSlot))next[i]=pending.shift()!;return next;};
 const same=(a:Shape|null,b:Shape|null)=>a===null||b===null?a===b:a.family===b.family&&JSON.stringify(a.cells)===JSON.stringify(b.cells);
 const accept=(pieces:Shape[])=>{const next=distribute(pieces);return next.length!==s.pieces.length||next.some((p,i)=>!same(p,s.pieces[i]));};
 const g=redraw?reroll(s.core,count,s.rng,held,accept):generate(s.core,count,s.rng,held);if(g.status!=='ok')return false;
 s.pieces=distribute(g.pieces);s.diverse=!redraw&&held===null&&count===3&&new Set(g.pieces.map(p=>p.family)).size===3;s.failed=[];return true;
}
export function startStage(save:Save,targets:string[]=[]):boolean{
 const r=save.run;if(!r||r.phase!=='start')return false;const s=r.stage,l=level(r,'OP05');const allowed=abilities.filter(a=>a.active&&level(r,a.id)).map(a=>a.id);
 const n=l?Math.min(allowed.length,l===3?2:1):0;if(targets.length!==n||new Set(targets).size!==n||targets.some(t=>!allowed.includes(t)))return false;
 r.recharge=targets;if(targets[0])s.charges[targets[0]]+=l;if(targets[1])s.charges[targets[1]]++;
 populateInitialBoard(s.core,s.rng);r.phase='play';settle(save);return true;
}
export function selectRoute(save:Save,rule:Rule):boolean{
 const r=save.run;if(!r||r.phase!=='route')return false;const s=r.stage.core,stage=s.stage+1;
 if(!(stage===3?['normal','obstacle']:stage===7?['limit','combo']:[]).includes(rule))return false;
 next(r,rule);return true;
}
function next(r:Run,rule:Rule){const s=r.stage.core;r.stage=stageState(s.stage+1,s.difficulty,rule,s.character,s.levels,r.stage.rng);r.undo=null;r.recharge=[];r.phase='start';}
function unlock(save:Save,id:string){if(!save.progress.unlocked.includes(id)){save.progress.unlocked.push(id);save.run!.newUnlocks.push(id);}}
function commitStage(save:Save,clear:boolean){const r=save.run!,s=r.stage.core;r.total+=s.score;r.maxCombo=Math.max(r.maxCombo,s.maxCombo);r.manualTotal+=r.stage.manual;save.progress.large+=s.large;
 if(s.crossed)unlock(save,'DS03');if(save.progress.large>=20)unlock(save,'OP04');if(r.manualTotal>=3)unlock(save,'SV04');if(s.perfect)unlock(save,'SC05');if(s.maxCombo>=10)unlock(save,'CB05');if(clear&&s.stage===5)unlock(save,'SV05');r.undo=null;
}
function finish(save:Save,outcome:Result['outcome']){const r=save.run!,s=r.stage.core;if(r.phase==='result')return;r.phase='result';r.outcome=outcome;r.undo=null;r.rewards=[];
 if(outcome==='clear')save.progress.difficulty=Math.max(save.progress.difficulty,Math.min(3,s.difficulty+1));
 save.progress.history.push({id:r.id,outcome,stage:s.stage,score:r.total,seconds:r.seconds,character:s.character,difficulty:s.difficulty,maxCombo:r.maxCombo,levels:{...s.levels},unlocked:[...r.newUnlocks]});save.progress.history=save.progress.history.slice(-50);
}
export function abandon(save:Save){const r=save.run;if(!r||r.phase==='result')return;if(['start','play','rescue','error'].includes(r.phase)){r.total+=r.stage.core.score;r.maxCombo=Math.max(r.maxCombo,r.stage.core.maxCombo);}finish(save,'abandon');}
function reward(r:Run):string[]{const s=r.stage.core,all=r.pool.filter(id=>level(r,id)<3),out:string[]=[];
 const owned=all.filter(id=>level(r,id)>0);if(owned.length)out.push(pick(owned,owned.map(()=>1),r.rewardRng)!);
 const tags=new Set([...character(s.character).tags,...Object.keys(s.levels).flatMap(id=>ability(id).tags)]);
 const rareWeights=s.stage<=3?[70,25,5]:s.stage<=6?[55,35,10]:[40,40,20];const preferred=s.rule!=='normal'&&(s.stage===3||s.stage===5||s.stage===7);if(preferred){rareWeights[0]-=15;rareWeights[1]+=10;rareWeights[2]+=5;}
 let priority=preferred;for(let i=out.length;i<3;i++){let list=all.filter(id=>!out.includes(id)&&!level(r,id));const related=i===(owned.length?1:0);
 if(priority&&list.some(id=>ability(id).rarity!=='C')){list=list.filter(id=>ability(id).rarity!=='C');priority=false;}
 if(related&&list.some(id=>ability(id).tags.some(t=>tags.has(t))))list=list.filter(id=>ability(id).tags.some(t=>tags.has(t)));
 if(!list.length)list=all.filter(id=>!out.includes(id));if(!list.length)break;
 const groups=['C','R','E'].filter(g=>list.some(id=>ability(id).rarity===g));const rarity=pick(groups,groups.map(g=>rareWeights['CRE'.indexOf(g)]),r.rewardRng);const candidates=list.filter(id=>ability(id).rarity===rarity);
 out.push(pick(candidates,candidates.map(id=>related?1+ability(id).tags.filter(t=>tags.has(t)).length:1),r.rewardRng)!);
 }return out;}
export function chooseReward(save:Save,id:string):boolean{const r=save.run;if(!r||r.phase!=='reward'||!r.rewards.includes(id))return false;r.stage.core.levels[id]=level(r,id)+1;r.rewards=[];afterReward(r);return true;}
function afterReward(r:Run){const n=r.stage.core.stage+1;if(n===3||n===7)r.phase='route';else next(r,stageRule(n));}
function clearStage(save:Save){const r=save.run!;commitStage(save,true);if(r.stage.core.stage===10){finish(save,'clear');return;}r.rewards=reward(r);if(r.rewards.length)r.phase='reward';else afterReward(r);}
const legalAny=(r:Run)=>r.stage.pieces.some(p=>p&&positions(r.stage.core.board,p).length>0);
export function settle(save:Save){const r=save.run!;if(!['play','rescue','error'].includes(r.phase))return;const s=r.stage;
 if(s.core.score>=target(s.core.stage,s.core.difficulty)){clearStage(save);return;}
 if(remaining(r)<=0){commitStage(save,false);finish(save,'lose');return;}
 if(!s.pieces.some(Boolean)&&setPieces(r,Math.min(3,remaining(r)))){r.phase='play';return;}
 if(legalAny(r)){r.phase='play';return;}
 r.phase='rescue';if(!manualOptions(r).length)autoRescue(save);
}
export function play(save:Save,slot:number,x:number,y:number):boolean{const r=save.run;if(!r||r.phase!=='play')return false;const s=r.stage,p=s.pieces[slot];if(!p||!legal(s.core.board,p,x,y))return false;
 r.undo=clone(s);const done=s.pieces.filter(Boolean).length===1;const result=place(s.core,p,x,y,done&&s.diverse)!;s.core=result.state;s.pieces[slot]=null;s.failed=[];settle(save);return true;
}
export function manualOptions(r:Run):string[]{const s=r.stage,b=s.core.board,ps=s.pieces.filter((p):p is Shape=>!!p),out:string[]=[];
 if(available(r,'OP01')&&ps.some(p=>JSON.stringify(rotate(p).cells)!==JSON.stringify(p.cells)))out.push('OP01');
 for(const id of ['OP03','IRIS'])if(available(r,id)&&ps.length&&!s.failed.includes(id))out.push(id);
 if(available(r,'OP04')&&ps.some(p=>p.cells.length>1))out.push('OP04');
 if(b.includes(1))for(const id of ['DS04','SV02'])if(available(r,id))out.push(id);
 if(available(r,'SV04')&&r.undo)out.push('SV04');return out;
}
export type Action={id:string;slot?:number;x?:number;y?:number;morph?:'single'|'horizontal'|'vertical';hold?:number};
export function effectCells(r:Run,a:Action):number[]{const b=r.stage.core.board,x=a.x??-1,y=a.y??-1;if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=8||y<0||y>=8)return [];
 const i=y*8+x;if(a.id==='SV02'){if(b[i]!==1)return [];const adj=[i-8,i+8,...(x>0?[i-1]:[]),...(x<7?[i+1]:[])].filter(j=>b[j]===1).sort((a,b)=>a-b);return [i,...(level(r,'SV02')===3?adj.slice(0,1):[])];}
 if(a.id==='DS04'){const n=level(r,'DS04')===1?2:3;const indices=Array.from({length:64},(_,j)=>j).filter(j=>b[j]===1&&j%8>=x&&j%8<x+n&&Math.floor(j/8)>=y&&Math.floor(j/8)<y+n);if(level(r,'DS04')===3){const adj=Array.from({length:64},(_,j)=>j).filter(j=>{const xx=j%8,yy=Math.floor(j/8);return b[j]===1&&(((xx===x-1||xx===x+n)&&yy>=y&&yy<y+n)||((yy===y-1||yy===y+n)&&xx>=x&&xx<x+n));});indices.push(...adj.slice(0,2));}return indices;}return [];
}
export function act(save:Save,a:Action):boolean{const r=save.run;if(!r||!['play','rescue'].includes(r.phase)||!manualOptions(r).includes(a.id))return false;let s=r.stage;const l=level(r,a.id),slot=a.slot??-1,p=s.pieces[slot];
 switch(a.id){
 case 'OP01':{if(!p)return false;const q=rotate(p);if(JSON.stringify(q.cells)===JSON.stringify(p.cells))return false;s.pieces[slot]=q;break;}
 case 'OP04':{if(!p)return false;const q=SHAPES[a.morph==='horizontal'?1:a.morph==='vertical'?2:0];if(q.cells.length>=p.cells.length||(q.cells.length>1&&l<3))return false;s.pieces[slot]=q;s.diverse=false;break;}
 case 'DS04':case 'SV02':{const indices=effectCells(r,a);if(!indices.length)return false;erase(s.core.board,indices);break;}
 case 'OP03':case 'IRIS':{const count=s.pieces.filter(Boolean).length;if(a.hold!==undefined&&(a.id!=='OP03'||l!==3||count<2||!s.pieces[a.hold]))return false;const held=a.id==='OP03'&&l===3&&count>1&&a.hold!==undefined?s.pieces[a.hold]:null;
 if(!setPieces(r,count,held||null,true,held?a.hold!:-1)){s.failed.push(a.id);r.undo=null;if(r.phase==='rescue'&&!manualOptions(r).length)autoRescue(save);return true;}s.diverse=false;break;}
 case 'SV04':{if(!r.undo)return false;const charge=s.charges.SV04,manual=s.manual;r.stage=clone(r.undo);s=r.stage;s.charges.SV04=charge;s.manual=manual;s.core.rewindBonus=l===3;break;}
 default:return false;
 }
 if(a.id==='OP01'&&s.freeRotation)s.freeRotation=false;else s.charges[a.id]--;s.manual++;s.core.operation=level(r,'OP02')>0;r.undo=null;s.failed=[];settle(save);return true;
}
export function autoRescue(save:Save){const r=save.run;if(!r||r.phase!=='rescue')return;const s=r.stage;r.undo=null;
 if(available(r,'SV03')&&!s.failed.includes('SV03')){const n=s.pieces.filter(Boolean).length||Math.min(3,remaining(r));if(setPieces(r,n,null,true)){s.charges.SV03--;s.diverse=false;s.core.recoveryBonus=level(r,'SV03')===3;r.phase='play';return;}s.failed.push('SV03');}
 if(available(r,'SV05')){let count=0;for(let i=0;i<level(r,'SV05');i++)count+=wave(s.core.board);if(level(r,'SV05')===3){const col=densestLine(s.core.board,true);if(col>=0)count+=erase(s.core.board,lineIndices(col,true));}if(count){s.charges.SV05--;s.failed=[];settle(save);return;}}
 if(!s.pieces.some(Boolean)&&s.core.board.includes(0)){r.phase='error';return;}
 if(manualOptions(r).length){r.phase='rescue';return;}commitStage(save,false);finish(save,'lose');
}
