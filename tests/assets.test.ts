import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {characters} from '../src/content';
import {blank,newRun} from '../src/run';
import {portraitAsset,portraitState} from '../src/portraits';
import {expressionMarkup} from '../src/expressions';
const manifest=JSON.parse(readFileSync(new URL('../characters/sd-manifest.json',import.meta.url),'utf8'));
function pngBounds(data:Buffer){
 const chunks:Buffer[]=[];for(let offset=8;offset+12<=data.length;){const size=data.readUInt32BE(offset),type=data.toString('ascii',offset+4,offset+8);if(type==='IDAT')chunks.push(data.subarray(offset+8,offset+8+size));offset+=12+size;}
 const w=data.readUInt32BE(16),h=data.readUInt32BE(20),stride=w*4,raw=inflateSync(Buffer.concat(chunks));let prev=Buffer.alloc(stride),minX=w,minY=h,maxX=-1,maxY=-1,transparent=0;
 function paeth(a:number,b:number,c:number){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
 for(let y=0;y<h;y++){const start=y*(stride+1),filter=raw[start],row=Buffer.from(raw.subarray(start+1,start+1+stride));for(let i=0;i<stride;i++){const a=i>=4?row[i-4]:0,b=prev[i],c=i>=4?prev[i-4]:0;row[i]=(row[i]+(filter===1?a:filter===2?b:filter===3?Math.floor((a+b)/2):filter===4?paeth(a,b,c):0))&255;}for(let x=0;x<w;x++){if(row[x*4+3]){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}else transparent++;}prev=row;}
 return {bbox:[minX,minY,maxX+1,maxY+1],transparent};
}
describe('SD character assets',()=>{
 it.each(characters)('$id PNG hash, transparency, dimensions and foot baseline',ch=>{const a=manifest.assets.find(a=>a.file==='characters/'+ch.id+'/sd/normal.png');expect(a).toBeDefined();const data=readFileSync(new URL('../'+a.file,import.meta.url));expect(createHash('sha256').update(data).digest('hex')).toBe(a.sha256);expect(data.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');expect([data.readUInt32BE(16),data.readUInt32BE(20),data[24],data[25],data[28]]).toEqual([768,768,8,6,0]);const info=pngBounds(data);expect(info.transparent).toBeGreaterThan(0);expect(info.bbox).toEqual(a.content_bbox);expect(info.bbox[3]).toBe(704);});
 it.each(characters)('$id resolves normal and missing expressions safely',ch=>{const normal=portraitAsset(ch.id,'normal','fullbody');expect(normal.actual).toBe('normal');expect(normal.url).not.toBe('fullbody');for(const state of ['happy','surprised','pinch','defeat'] as const){const result=portraitAsset(ch.id,state,'fullbody');expect(result.normal).toBe(normal.url);expect(result.actual==='normal'||result.actual===state).toBe(true);}});
 it('uses reaction, pinch and stage outcomes',()=>{const s=blank();newRun(s,'mint',0,1,'asset');const r=s.run!;r.phase='play';expect(portraitState(r,'happy')).toBe('happy');expect(portraitState(r,'surprised')).toBe('surprised');r.stage.core.board.fill(1,0,48);expect(portraitState(r,'happy')).toBe('pinch');r.phase='rescue';expect(portraitState(r)).toBe('pinch');r.phase='reward';expect(portraitState(r)).toBe('happy');r.phase='result';r.outcome='lose';expect(portraitState(r)).toBe('defeat');});
});

it('all five SD characters have four distinct aligned expression overlays',()=>{for(const ch of characters){const variants=['happy','surprised','pinch','defeat'] as const;const markup=variants.map(state=>expressionMarkup(ch.id,state,'normal'));expect(new Set(markup).size).toBe(4);for(let i=0;i<4;i++){expect(markup[i]).toContain('viewBox="0 0 768 768"');expect(markup[i]).toContain('data-expression="'+variants[i]+'"');expect(expressionMarkup(ch.id,variants[i],variants[i])).toBe('');}expect(expressionMarkup(ch.id,'normal','normal')).toBe('');}});
