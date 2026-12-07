// Shared palette for CSS and Canvas. Surface colors remain light and text stays dark.
export type Theme={bg:string;glow:string;panel:string;button:string;text:string;muted:string;line:string;accent:string;accentSoft:string;ink:string;board:string;empty:string;emptyLine:string;light:string;block:string;dark:string;edge:string;radius:number;finish:'leaf'|'sun'|'water'|'gem'|'petal'};
export const themes:Record<string,Theme>={
 mint:{bg:'#F3FFF9',glow:'#C7EFDC',panel:'#E7FAF1',button:'#F7FFFB',text:'#1F3A33',muted:'#41635A',line:'#A4CBB8',accent:'#246E54',accentSoft:'#BDEFD9',ink:'#173D30',board:'#BCDCCF',empty:'#DDEFE6',emptyLine:'#C3DCD0',light:'#D5FFEB',block:'#77D9B0',dark:'#3FA77C',edge:'#287953',radius:.19,finish:'leaf'},
 sol:{bg:'#FFF8EF',glow:'#FFDFAC',panel:'#FFF0D8',button:'#FFF9F0',text:'#4A2E10',muted:'#79542C',line:'#E3BD87',accent:'#98520B',accentSoft:'#FFDA9A',ink:'#512E08',board:'#E7C99A',empty:'#F8E7CB',emptyLine:'#EAD1AB',light:'#FFF2BF',block:'#FFB347',dark:'#E58422',edge:'#B46312',radius:.15,finish:'sun'},
 aqua:{bg:'#F2FBFF',glow:'#C1E9FB',panel:'#E3F5FF',button:'#F7FCFF',text:'#16384A',muted:'#3C6278',line:'#A3CBDD',accent:'#21688F',accentSoft:'#BDEBFF',ink:'#123B54',board:'#B2D9EA',empty:'#DCEEF6',emptyLine:'#BFDCEB',light:'#E1FBFF',block:'#67C8FF',dark:'#2C96CF',edge:'#216B9D',radius:.11,finish:'water'},
 iris:{bg:'#F8F5FF',glow:'#DED3FA',panel:'#EFE9FF',button:'#FBF9FF',text:'#2E2353',muted:'#62537F',line:'#C4B5DF',accent:'#6546A7',accentSoft:'#D9CCFF',ink:'#35255C',board:'#C9BDE4',empty:'#E7DFF5',emptyLine:'#D0C3E7',light:'#EDE4FF',block:'#A98CFF',dark:'#7657C9',edge:'#60449D',radius:.08,finish:'gem'},
 rose:{bg:'#FFF6FA',glow:'#F9D5E3',panel:'#FFEAF1',button:'#FFF9FC',text:'#4D2132',muted:'#785064',line:'#E1B5C6',accent:'#9B3D64',accentSoft:'#FFD1E1',ink:'#54253A',board:'#E4BFCF',empty:'#F5E0E9',emptyLine:'#E6C8D5',light:'#FFE6EE',block:'#F08FB4',dark:'#C95F8B',edge:'#A64469',radius:.18,finish:'petal'}
};
export const themeFor=(id:string)=>themes[id]||themes.mint;
export function applyTheme(root:HTMLElement,id:string){
 const t=themeFor(id);root.dataset.theme=themes[id]?id:'mint';
 for(const [key,value] of Object.entries(t))if(typeof value==='string')root.style.setProperty('--theme-'+key.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),value);
 root.style.setProperty('--block-radius',Math.round(t.radius*100)+'%');
}
// All occupied cells, previews and effects use the active character palette.
export function drawBlock(ctx:CanvasRenderingContext2D,x:number,y:number,cell:number,t:Theme){
 const pad=2,w=cell-pad*2,r=Math.max(2,w*t.radius);
 const gradient=ctx.createLinearGradient(x,y,x+cell*.35,y+cell);
 gradient.addColorStop(0,t.light);gradient.addColorStop(.36,t.block);gradient.addColorStop(1,t.dark);
 ctx.beginPath();ctx.roundRect(x+pad,y+pad,w,w,r);ctx.fillStyle=gradient;ctx.fill();
 ctx.strokeStyle=t.edge;ctx.lineWidth=Math.max(1,cell*.025);ctx.stroke();
 ctx.save();ctx.clip();ctx.fillStyle='#FFFFFF35';
 if(t.finish==='leaf'||t.finish==='petal'){
  ctx.beginPath();ctx.ellipse(x+cell*.36,y+cell*.29,cell*.21,cell*.09,-.48,0,Math.PI*2);ctx.fill();
 }else if(t.finish==='sun'){
  ctx.beginPath();ctx.arc(x+cell*.27,y+cell*.25,cell*.11,0,Math.PI*2);ctx.fill();
 }else{
  ctx.beginPath();ctx.moveTo(x+cell*.18,y+cell*.18);ctx.lineTo(x+cell*.78,y+cell*.18);ctx.lineTo(x+cell*.18,y+cell*.69);ctx.closePath();ctx.fill();
 }
 ctx.strokeStyle='#FFFFFF60';ctx.lineWidth=Math.max(1,cell*.025);ctx.beginPath();ctx.moveTo(x+cell*.21,y+cell*.13);ctx.lineTo(x+cell*.77,y+cell*.13);ctx.stroke();
 ctx.restore();
}
