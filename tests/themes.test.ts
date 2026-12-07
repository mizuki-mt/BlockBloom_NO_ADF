import {describe,it,expect} from 'vitest';
import {themes,themeFor} from '../src/themes';
const luminance=(hex:string)=>{const rgb=hex.slice(1).match(/../g)!.map(v=>parseInt(v,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];};
const contrast=(a:string,b:string)=>{const l=[luminance(a),luminance(b)].sort((a,b)=>b-a);return (l[0]+.05)/(l[1]+.05);};
describe('character themes',()=>{
 it('five palettes have distinct block finishes and readable text',()=>{expect(Object.keys(themes)).toEqual(['mint','sol','aqua','iris','rose']);expect(new Set(Object.values(themes).map(t=>t.finish)).size).toBe(5);
 for(const t of Object.values(themes)){for(const surface of [t.bg,t.panel,t.button]){expect(contrast(t.text,surface)).toBeGreaterThanOrEqual(4.5);expect(contrast(t.muted,surface)).toBeGreaterThanOrEqual(4.5);}expect(contrast(t.ink,t.accentSoft)).toBeGreaterThanOrEqual(4.5);}
 expect(themeFor('unknown')).toBe(themes.mint);
 });
});
