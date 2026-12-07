/// <reference types="vite/client" />
import type {Run} from './run';
export type PortraitState='normal'|'happy'|'surprised'|'pinch'|'defeat';
const urls=import.meta.glob<string>('../characters/*/sd/*.png',{eager:true,query:'?url',import:'default'});
const path=(id:string,state:PortraitState)=>'../characters/'+id+'/sd/'+state+'.png';
export function portraitState(run:Run,celebration:PortraitState='normal'):PortraitState{
 if(run.phase==='result'&&run.outcome==='lose')return 'defeat';
 if(run.phase==='reward'||(run.phase==='result'&&run.outcome==='clear'))return 'happy';
 if(run.phase==='rescue'||run.phase==='error'||run.stage.core.board.filter(Boolean).length>=48)return 'pinch';
 return celebration;
}
export function portraitAsset(id:string,state:PortraitState,fullbody:string){
 const normal=urls[path(id,'normal')];
 return {url:urls[path(id,state)]||normal||fullbody,normal:normal||fullbody,actual:urls[path(id,state)]?state:normal?'normal':'fullbody'};
}
