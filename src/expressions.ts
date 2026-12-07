import type {PortraitState} from './portraits';
type Face={x:number;y:number;rx:number;ry:number;skin:string;shadow:string;ink:string;tilt:number;cheek:[number,number];drop:[number,number]};
const faces:Record<string,Face>={
 mint:{x:390,y:373,rx:25,ry:15,skin:'#FFF1E8',shadow:'#FBE4DA',ink:'#824C48',tilt:0,cheek:[326,361],drop:[468,352]},
 sol:{x:440,y:385,rx:31,ry:27,skin:'#FFF0E5',shadow:'#FBE3D6',ink:'#824738',tilt:18,cheek:[387,357],drop:[495,376]},
 aqua:{x:422,y:365,rx:29,ry:24,skin:'#FFF0E4',shadow:'#FCE2D6',ink:'#8C4949',tilt:-8,cheek:[370,360],drop:[478,337]},
 iris:{x:404,y:360,rx:24,ry:15,skin:'#FFF1E6',shadow:'#FBE5DA',ink:'#84504A',tilt:-12,cheek:[355,353],drop:[471,337]},
 rose:{x:393,y:370,rx:29,ry:24,skin:'#FFF0E3',shadow:'#FCE4D7',ink:'#86434B',tilt:-12,cheek:[344,367],drop:[452,345]}
};
export function expressionMarkup(id:string,state:PortraitState,actual:string):string{
 const f=faces[id];if(!f||state==='normal'||actual!=='normal')return '';
 const {x,y,rx,ry,skin,shadow,ink,tilt,cheek,drop}=f;
 const mouth=state==='happy'?'<path d="M-15 -4 Q0 2 15 -4 Q14 14 0 15 Q-14 13 -15 -4Z" fill="#A94D52"/><path d="M-10 8 Q0 2 10 8 Q6 14 0 14 Q-6 14 -10 8" fill="#F7A7A5"/>':state==='surprised'?'<ellipse cy="1" rx="8" ry="11" fill="#AE5557"/><ellipse cy="6" rx="5" ry="4" fill="#F3A09D"/>':state==='pinch'?'<path d="M-12 2 Q-7 -4 -2 1 T8 0 L12 2" fill="none" stroke-linecap="round"/>':'<path d="M-12 4 Q0 -8 12 4" fill="none" stroke-linecap="round"/>';
 const marks=state==='happy'?'<g fill="#F2A0A1" opacity=".65" stroke="none"><ellipse cx="'+cheek[0]+'" cy="'+cheek[1]+'" rx="11" ry="5"/></g>':state==='surprised'?'<g stroke="#FFF4C4" stroke-width="4" stroke-linecap="round"><path d="M'+(drop[0]+20)+' '+(drop[1]-25)+' l7 -12 m4 23 l12 -3"/></g>':state==='pinch'?'<path d="M'+drop[0]+' '+(drop[1]-9)+' q-12 15 -6 20 q8 7 12 -1 q4 -7 -6 -19Z" fill="#8DDEF9" stroke="#3F8CB0" stroke-width="1.8"/>':'<g fill="#B2E6FF" stroke="#629BC7" stroke-width="1.4" opacity=".9"><path d="M'+cheek[0]+' '+(cheek[1]-6)+' q-7 12 -3 16 q6 5 8 -2 q2 -5 -5 -14Z"/><path d="M'+drop[0]+' '+(drop[1]-3)+' q-7 12 -3 16 q6 5 8 -2 q2 -5 -5 -14Z"/></g>';
 return '<svg class="face-overlay" data-expression="'+state+'" viewBox="0 0 768 768" aria-hidden="true"><defs><radialGradient id="face-patch"><stop offset="0%" stop-color="'+skin+'"/><stop offset="75%" stop-color="'+skin+'"/><stop offset="100%" stop-color="'+shadow+'" stop-opacity="0"/></radialGradient></defs><g transform="translate('+x+' '+y+') rotate('+tilt+')"><ellipse rx="'+rx+'" ry="'+ry+'" fill="url(#face-patch)"/><g stroke="'+ink+'" stroke-width="1.8" stroke-linejoin="round">'+mouth+'</g></g>'+marks+'</svg>';
}
