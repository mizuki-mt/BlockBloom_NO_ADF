import {randomId} from './id';
import {blank} from './run';
import type {Save,StageState,Run} from './run';
import {abilities,characters} from './content';
import {SHAPES,positions,target} from './core';
const ids=new Set(abilities.map(a=>a.id)),chars=new Set(characters.map(c=>c.id));
const integer=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const bool=(v:unknown)=>typeof v==='boolean';
function levels(v:any,charges=false){return v&&typeof v==='object'&&!Array.isArray(v)&&Object.entries(v).every(([id,l])=>(ids.has(id)||(charges&&id==='IRIS'))&&integer(l,charges?0:1,charges?7:3));}
function rng(v:any){return v&&integer(v.seed,0,4294967295)&&(v.algorithm===undefined||v.algorithm===1);}
function stage(v:any):v is StageState{
 const c=v?.core;if(!c||!Array.isArray(c.board)||c.board.length!==64||!c.board.every(x=>integer(x,0,2))||!integer(c.stage,1,10)||!integer(c.difficulty,0,3)||!chars.has(c.character)||!['normal','obstacle','limit','combo'].includes(c.rule)||!levels(c.levels))return false;
 if(!['score','combo','misses','lines','moves','maxCombo','large','perfectCount'].every(k=>integer(c[k]))||!['crossed','perfect','operation','rewindBonus','recoveryBonus'].every(k=>bool(c[k])))return false;
 return Array.isArray(v.pieces)&&v.pieces.length<=3&&v.pieces.every(p=>p===null||SHAPES.some(s=>s.family===p?.family&&s.group===p.group&&JSON.stringify(s.cells)===JSON.stringify(p.cells)))&&rng(v.rng)&&levels(v.charges,true)&&bool(v.freeRotation)&&bool(v.diverse)&&integer(v.manual)&&Array.isArray(v.failed)&&v.failed.every(x=>ids.has(x)||x==='IRIS');
}
function idList(v:any){return Array.isArray(v)&&v.every(x=>ids.has(x))&&new Set(v).size===v.length;}
function result(v:any){return v&&typeof v.id==='string'&&['clear','lose','abandon'].includes(v.outcome)&&integer(v.stage,1,10)&&integer(v.score)&&integer(v.seconds)&&chars.has(v.character)&&integer(v.difficulty,0,3)&&integer(v.maxCombo)&&levels(v.levels)&&idList(v.unlocked);}
function shapeRun(v:any):v is Run{return v&&typeof v.id==='string'&&['start','play','reward','route','rescue','error','result'].includes(v.phase)&&stage(v.stage)&&rng(v.rewardRng)&&idList(v.pool)&&idList(v.rewards)&&v.rewards.length<=3&&integer(v.total)&&integer(v.maxCombo)&&integer(v.manualTotal)&&integer(v.seconds)&&(v.undo===null||stage(v.undo))&&(v.outcome===null||['clear','lose','abandon'].includes(v.outcome))&&idList(v.newUnlocks)&&idList(v.recharge)&&(v.phase==='result')===(v.outcome!==null)&&(v.phase!=='reward'||v.rewards.length>0);}
function run(v:any):v is Run{
 if(!shapeRun(v))return false;
 const s=v.stage,c=s.core,hasLegal=s.pieces.some(p=>p&&positions(c.board,p).length>0);
 if(!v.id||!v.pool.includes(characters.find(ch=>ch.id===c.character)!.initial)||Object.keys(c.levels).some(id=>!v.pool.includes(id))||v.rewards.some(id=>!v.pool.includes(id)||(c.levels[id]||0)>=3))return false;
 if(v.phase==='start'&&(s.pieces.some(Boolean)||c.moves!==0||c.score!==0))return false;
 if(v.phase==='play'&&!hasLegal)return false;
 if((v.phase==='rescue'||v.phase==='error')&&hasLegal)return false;
 if(v.phase==='reward'&&(c.stage>=10||c.score<target(c.stage,c.difficulty)))return false;
 if(v.phase==='route'&&![2,6].includes(c.stage))return false;
 if(v.phase!=='reward'&&v.rewards.length)return false;
 if(v.undo&&(!['play','rescue','error'].includes(v.phase)||v.undo.core.stage!==c.stage||v.undo.core.character!==c.character||v.undo.core.rule!==c.rule))return false;
 return true;
}
export function valid(v:any):v is Save{const p=v?.progress;return v?.version===1&&integer(v.revision)&&p&&idList(p.unlocked)&&integer(p.difficulty,0,3)&&integer(p.large)&&bool(p.reduced)&&Array.isArray(p.history)&&p.history.length<=50&&p.history.every(result)&&new Set(p.history.map((h:any)=>h.id)).size===p.history.length&&(v.run===null||(run(v.run)&&(v.run.phase!=='result'||p.history.some(h=>h.id===v.run.id))));}
const key='current';
export async function openSave():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const req=indexedDB.open('block-bloom-no-adf',1);req.onupgradeneeded=()=>req.result.createObjectStore('state');req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);req.onblocked=()=>reject(Error('データベースが別のタブで使用中です'));});}
export async function readSave(db:IDBDatabase):Promise<Save>{return new Promise((resolve,reject)=>{const req=db.transaction('state').objectStore('state').get(key);req.onsuccess=()=>{if(req.result===undefined)resolve(blank());else if(valid(req.result))resolve(req.result);else reject(Error('セーブデータの形式が不正です。既存データは保持しています。'));};req.onerror=()=>reject(req.error);});}
export async function writeSave(db:IDBDatabase,next:Save,expected:number):Promise<void>{
 if(!valid(next)||next.revision!==expected+1)throw Error('保存対象が不正です');
 return new Promise((resolve,reject)=>{const tx=db.transaction('state','readwrite'),store=tx.objectStore('state'),req=store.get(key);let cause:Error|null=null;
 req.onsuccess=()=>{const prev=req.result;if((prev===undefined?0:prev?.revision)!==expected||(prev!==undefined&&!valid(prev))){cause=Error('別タブの変更、または不正なセーブを検出しました');tx.abort();return;}try{store.put(next,key);}catch(e){cause=e instanceof Error?e:Error(String(e));tx.abort();}};
 tx.oncomplete=()=>resolve();tx.onabort=()=>reject(cause||tx.error||Error('保存失敗'));tx.onerror=()=>reject(tx.error||Error('保存失敗'));});
}

export async function backupInvalid(db:IDBDatabase):Promise<void>{return new Promise((resolve,reject)=>{const tx=db.transaction('state','readwrite'),store=tx.objectStore('state'),req=store.get(key);let cause:Error|null=null;req.onsuccess=()=>{if(req.result===undefined||valid(req.result)){cause=Error('破損したデータが見つかりません。再読み込みしてください。');tx.abort();return;}store.put(req.result,'backup:'+Date.now()+':'+randomId());store.delete(key);};tx.oncomplete=()=>resolve();tx.onabort=()=>reject(cause||tx.error||Error('退避に失敗しました'));tx.onerror=()=>reject(tx.error||Error('退避に失敗しました'));});}
