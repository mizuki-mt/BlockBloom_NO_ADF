import {test,expect} from '@playwright/test';
test('start, place, pause, resume after reload',async({page})=>{
 await page.goto('./');await expect(page.getByRole('heading',{name:'Block Bloom'})).toBeVisible();
 await page.getByRole('button',{name:'新規開始'}).click();await page.getByRole('button',{name:'この条件で開始'}).click();await page.getByRole('button',{name:'ステージ開始'}).click();
 await expect(page.locator('#board')).toBeVisible();
 const pos=await firstPosition(page),p=page.locator('[data-slot="0"]');await p.click();const b=await page.locator('#board').boundingBox();if(!b)throw Error('no board');await page.locator('#board').click({position:{x:(pos.x+.5)*b.width/8,y:(pos.y+.5)*b.height/8}});
 await expect(p).toBeDisabled();
 await page.getByRole('button',{name:'ポーズ'}).click();await page.getByRole('button',{name:'タイトルへ（保存済み）'}).click();await page.reload();await page.getByRole('button',{name:'途中再開'}).click();await expect(page.locator('#board')).toBeVisible();await expect(p).toBeDisabled();
 const over=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);expect(over).toBe(false);
});
test('book and setting',async({page})=>{await page.goto('./');await page.getByRole('button',{name:'能力図鑑'}).click();await expect(page.getByText('解放 24 / 30')).toBeVisible();await expect(page.locator('.book .ability')).toHaveCount(30);await page.getByRole('button',{name:'戻る'}).click();await page.getByRole('button',{name:'設定'}).click();await page.locator('#reduce').check();await expect(page.locator('html')).toHaveClass(/reduced/);await page.reload();await expect(page.locator('html')).toHaveClass(/reduced/);});

test('stale tab cannot overwrite a newer save',async({page,context})=>{
 await page.goto('./');const other=await context.newPage();await other.goto('./');
 await page.getByRole('button',{name:'新規開始'}).click();await other.getByRole('button',{name:'新規開始'}).click();
 await page.getByRole('button',{name:'この条件で開始'}).click();await expect(page.getByRole('button',{name:'ステージ開始'})).toBeVisible();
 await other.getByRole('button',{name:'この条件で開始'}).click();await expect(other.getByRole('alert')).toContainText('保存できません');
 await other.getByRole('button',{name:'保存済みに戻る'}).click();await other.getByRole('button',{name:'途中再開'}).click();await expect(other.getByRole('button',{name:'ステージ開始'})).toBeVisible();
});
test('invalid save is preserved until confirmed backup',async({page})=>{
 await page.goto('./');await expect(page.getByRole('heading',{name:'Block Bloom'})).toBeVisible();
 await page.evaluate(()=>new Promise<void>((resolve,reject)=>{const req=indexedDB.open('block-bloom-no-adf',1);req.onsuccess=()=>{const db=req.result,tx=db.transaction('state','readwrite');tx.objectStore('state').put({version:999,marker:'keep'},'current');tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>reject(tx.error);};req.onerror=()=>reject(req.error);}));
 await page.reload();await expect(page.getByText('保存データを読み込めません',{exact:false})).toBeVisible();
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'破損データを退避して新規開始'}).click();
 await expect(page.getByRole('button',{name:'新規開始',exact:true})).toBeVisible();
 const keys=await page.evaluate(()=>new Promise<IDBValidKey[]>((resolve,reject)=>{const req=indexedDB.open('block-bloom-no-adf',1);req.onsuccess=()=>{const db=req.result,q=db.transaction('state').objectStore('state').getAllKeys();q.onsuccess=()=>{db.close();resolve(q.result);};q.onerror=()=>reject(q.error);};req.onerror=()=>reject(req.error);}));
 expect(keys.some(k=>typeof k==='string'&&k.startsWith('backup:'))).toBe(true);
});

import {blank,newRun,startStage,settle,chooseReward,stageState} from '../src/run';
import type {Save} from '../src/run';
import {target,SHAPES,findOrder,positions,completed} from '../src/core';
import {valid} from '../src/storage';
import type {Page} from '@playwright/test';
async function readCurrent(page:Page):Promise<Save>{return page.evaluate(()=>new Promise<Save>((resolve,reject)=>{const req=indexedDB.open('block-bloom-no-adf',1);req.onsuccess=()=>{const db=req.result,q=db.transaction('state').objectStore('state').get('current');q.onsuccess=()=>{db.close();resolve(q.result);};q.onerror=()=>reject(q.error);};req.onerror=()=>reject(req.error);}));}
async function firstPosition(page:Page){const s=(await readCurrent(page)).run!.stage;const pos=positions(s.core.board,s.pieces[0]!)[0];if(!pos)throw Error('first piece cannot be placed');return pos;}
async function seed(page:Page,s:Save){expect(valid(s)).toBe(true);await page.goto('./');await expect(page.getByRole('heading',{name:'Block Bloom'})).toBeVisible();await page.evaluate(value=>new Promise<void>((resolve,reject)=>{const req=indexedDB.open('block-bloom-no-adf',1);req.onsuccess=()=>{const db=req.result,tx=db.transaction('state','readwrite');tx.objectStore('state').put(value,'current');tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>reject(tx.error);};req.onerror=()=>reject(req.error);}),s);await page.reload();}
function fixture(stage=1){const s=blank();newRun(s,'iris',0,456,'fixture');const r=s.run!;r.stage=stageState(stage,0,'normal','iris',{OP01:1},{seed:123});startStage(s);return s;}
test('reward and route resume with identical candidates',async({page})=>{
 const s=fixture(2);s.run!.stage.core.score=target(2,0);settle(s);await seed(page,s);
 await page.getByRole('button',{name:'途中再開'}).click();await expect(page.getByRole('heading',{name:'Stage 2 CLEAR'})).toBeVisible();const before=await page.locator('.reward-card').allTextContents();await page.reload();await page.getByRole('button',{name:'途中再開'}).click();await expect(page.locator('.reward-card')).toHaveCount(before.length);expect(await page.locator('.reward-card').allTextContents()).toEqual(before);
 await page.locator('.reward-card').first().click();await expect(page.getByRole('heading',{name:'Stage 3 ルート選択'})).toBeVisible();await page.reload();await page.getByRole('button',{name:'途中再開'}).click();await expect(page.getByRole('heading',{name:'Stage 3 ルート選択'})).toBeVisible();await page.locator('.reward-card').last().click();await expect(page.getByRole('button',{name:'ステージ開始'})).toBeVisible();
});
test('rescue and result resume',async({page})=>{
 const s=fixture();const r=s.run!;r.stage.core.board=Array.from({length:64},(_,i)=>i%9===0?0:1);r.stage.pieces=[SHAPES.find(p=>p.cells.length===9)!];settle(s);expect(r.phase).toBe('rescue');await seed(page,s);await page.getByRole('button',{name:'途中再開'}).click();await expect(page.getByText('配置不能。',{exact:false})).toBeVisible();await page.getByRole('button',{name:'固有リロール',exact:false}).click();await page.getByRole('button',{name:'確定'}).click();await expect(page.getByText('ドラッグ / タップで配置',{exact:false})).toBeVisible();
 await page.getByRole('button',{name:'ポーズ'}).click();page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'ラン放棄'}).click();await expect(page.getByRole('heading',{name:'ラン終了'})).toBeVisible();await page.reload();await page.getByRole('button',{name:'前回の結果'}).click();await expect(page.getByRole('heading',{name:'ラン終了'})).toBeVisible();
});
test('failed save blocks input and retry commits once',async({page})=>{
 await page.goto('./');await page.getByRole('button',{name:'新規開始'}).click();await page.getByRole('button',{name:'この条件で開始'}).click();await page.getByRole('button',{name:'ステージ開始'}).click();await expect(page.locator('#board')).toBeVisible();
 await page.evaluate(()=>{const proto=IDBObjectStore.prototype,original=proto.put;proto.put=function(...args){proto.put=original;throw new DOMException('test quota','QuotaExceededError');};});
 const pos=await firstPosition(page);await page.locator('[data-slot="0"]').click();const box=await page.locator('#board').boundingBox();if(!box)throw Error('no board');await page.locator('#board').click({position:{x:(pos.x+.5)*box.width/8,y:(pos.y+.5)*box.height/8}});await expect(page.getByRole('alert')).toContainText('保存できませんでした');await expect(page.locator('[data-slot="0"]')).not.toBeDisabled();await page.getByRole('button',{name:'再試行',exact:true}).click();await expect(page.locator('[data-slot="0"]')).toBeDisabled();await page.reload();await page.getByRole('button',{name:'途中再開'}).click();await expect(page.locator('[data-slot="0"]')).toBeDisabled();
});
test('mouse drag, cancellation and board-size ghost',async({page},info)=>{
 test.skip(info.project.name.startsWith('mobile'),'mouse-specific test');
 await page.goto('./');await page.getByRole('button',{name:'新規開始'}).click();await page.getByRole('button',{name:'この条件で開始'}).click();await page.getByRole('button',{name:'ステージ開始'}).click();
 const pos=await firstPosition(page),piece=page.locator('[data-slot="0"] .mini'),board=page.locator('#board');const p=await piece.boundingBox(),b=await board.boundingBox();if(!p||!b)throw Error('missing bounds');
 await page.mouse.move(p.x+2,p.y+2);await page.mouse.down();await page.mouse.move(b.x+(pos.x+.5)*b.width/8,b.y+(pos.y+.5)*b.height/8,{steps:6});await expect(page.locator('.drag-ghost')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('.drag-ghost')).toHaveCount(0);await page.mouse.up();await expect(page.locator('[data-slot="0"]')).not.toBeDisabled();
 await page.mouse.move(p.x+2,p.y+2);await page.mouse.down();await page.mouse.move(b.x+(pos.x+.5)*b.width/8,b.y+(pos.y+.5)*b.height/8,{steps:6});await page.mouse.up();await expect(page.locator('[data-slot="0"]')).toBeDisabled();
});

test('all five SD portraits load in the built game',async({page})=>{
 for(const id of ['mint','sol','aqua','iris','rose']){
  const s=blank();newRun(s,id,0,123,'sd-'+id);startStage(s);await seed(page,s);
  await page.getByRole('button',{name:'途中再開'}).click();const img=page.locator('.left .sd-portrait');await expect(img).toHaveAttribute('data-asset-state','normal');
  await expect.poll(()=>img.evaluate((node:HTMLImageElement)=>[node.naturalWidth,node.naturalHeight])).toEqual([768,768]);
  await expect(page.locator('.left .sd-avatar')).toHaveAttribute('data-reaction','normal');
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);expect(overflow).toBe(false);
 }
});
test('SD pinch and reward fallbacks load',async({page})=>{
 const s=fixture(),r=s.run!;r.stage.core.board=Array.from({length:64},(_,i)=>i%9===0?0:1);r.stage.pieces=[SHAPES.find(p=>p.cells.length===9)!];settle(s);await seed(page,s);await page.getByRole('button',{name:'途中再開'}).click();await expect(page.locator('.sd-avatar')).toHaveAttribute('data-reaction','pinch');await expect.poll(()=>page.locator('.sd-portrait').evaluate((n:HTMLImageElement)=>n.naturalWidth)).toBe(768);
 const reward=fixture(2);reward.run!.stage.core.score=target(2,0);settle(reward);await seed(page,reward);await page.getByRole('button',{name:'途中再開'}).click();await expect(page.locator('.sd-avatar')).toHaveAttribute('data-reaction','happy');await expect.poll(()=>page.locator('.sd-portrait').evaluate((n:HTMLImageElement)=>n.naturalWidth)).toBe(768);
});

test('viewport reflow at additional target widths and orientation',async({page},info)=>{
 test.skip(info.project.name!=='chromium','one browser for extra viewport checks');
 const s=fixture();await seed(page,s);await page.getByRole('button',{name:'途中再開'}).click();
 for(const [width,height] of [[430,932],[844,390],[3440,1440],[1280,720],[320,720]]){await page.setViewportSize({width,height});const board=page.locator('#board');await expect(board).toBeVisible();const box=await board.boundingBox();expect(box).not.toBeNull();expect(Math.abs(box!.width-box!.height)).toBeLessThan(2);expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);await expect(page.locator('[data-slot="0"]')).toBeEnabled();}
});
test('paused time is excluded and new runs start with zero time',async({page},info)=>{
 test.skip(info.project.name!=='chromium','one browser for clock check');
 await page.goto('./');await page.getByRole('button',{name:'新規開始'}).click();await page.getByRole('button',{name:'この条件で開始'}).click();await page.getByRole('button',{name:'ステージ開始'}).click();await page.waitForTimeout(1150);await page.getByRole('button',{name:'ポーズ'}).click();await expect(page.getByRole('heading',{name:'ポーズ'})).toBeVisible();await page.waitForTimeout(1150);page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'ラン放棄'}).click();await expect(page.getByRole('heading',{name:'ラン終了'})).toBeVisible();
 const current=()=>page.evaluate(()=>new Promise<Save>((resolve,reject)=>{const req=indexedDB.open('block-bloom-no-adf',1);req.onsuccess=()=>{const db=req.result,q=db.transaction('state').objectStore('state').get('current');q.onsuccess=()=>{db.close();resolve(q.result);};q.onerror=()=>reject(q.error);};req.onerror=()=>reject(req.error);}));
 const old=await current();expect(old.run!.seconds).toBeGreaterThanOrEqual(1);expect(old.run!.seconds).toBeLessThan(3);expect(old.progress.history.at(-1)!.seconds).toBe(old.run!.seconds);await page.getByRole('button',{name:'再挑戦'}).click();await page.getByRole('button',{name:'この条件で開始'}).click();await expect(page.getByRole('button',{name:'ステージ開始'})).toBeVisible();expect((await current()).run!.seconds).toBe(0);
});

test('sustained legal play with reloads and persisted revisions',async({page},info)=>{
 test.skip(!['chromium','mobile-webkit'].includes(info.project.name),'desktop and mobile representative browsers');test.setTimeout(120000);
 const s=blank();s.progress.reduced=true;newRun(s,'mint',0,8675309,'sustained');startStage(s);await seed(page,s);await page.getByRole('button',{name:'途中再開'}).click();
 const current=()=>page.evaluate(()=>new Promise<Save>((resolve,reject)=>{const req=indexedDB.open('block-bloom-no-adf',1);req.onsuccess=()=>{const db=req.result,q=db.transaction('state').objectStore('state').get('current');q.onsuccess=()=>{db.close();resolve(q.result);};q.onerror=()=>reject(q.error);};req.onerror=()=>reject(req.error);}));
 let state=await current(),moves=0,actions=0;const timings:number[]=[];
 while(moves<60&&actions++<100){const r=state.run!,st=r.stage,phase=r.phase,revision=state.revision;
 if(phase==='reward'){await page.locator('.reward-card').first().click();}
 else if(phase==='route'){await page.locator('.reward-card').first().click();}
 else if(phase==='start'){const charge=page.locator('[data-action^="charge:"]');if(await charge.count()){const n=st.core.levels.OP05===3?2:1;for(let i=0;i<Math.min(n,await charge.count());i++)await charge.nth(i).click();}await page.getByRole('button',{name:'ステージ開始'}).click();}
 else if(phase==='play'){const slots=st.pieces.flatMap((p,i)=>p?[i]:[]),shapes=slots.map(i=>st.pieces[i]!);const order=findOrder(st.core,shapes,2000);let m=order.status==='ok'?order.moves[0]:null;if(!m){for(let i=0;i<shapes.length;i++){const pos=positions(st.core.board,shapes[i])[0];if(pos){m={slot:i,...pos};break;}}}if(!m)throw Error('no legal move');const board=page.locator('#board');await page.locator('[data-slot="'+slots[m.slot]+'"]').click();const b=await board.boundingBox();if(!b)throw Error('no board');const begin=performance.now();await board.click({position:{x:(m.x+.5)*b.width/8,y:(m.y+.5)*b.height/8}});await expect.poll(async()=> (await current()).revision).toBeGreaterThan(revision);timings.push(performance.now()-begin);moves++;}
 else if(phase==='rescue'){await page.getByRole('button',{name:'自動救済へ'}).click();}
 else break;
 await expect.poll(async()=> (await current()).revision).toBeGreaterThan(revision);state=await current();expect(valid(state)).toBe(true);
 if(moves>0&&moves%15===0&&phase==='play'&&state.run!.phase!=='result'){await page.reload();await page.getByRole('button',{name:'途中再開'}).click();expect(await current()).toEqual(state);}
 }
 expect(moves).toBe(60);expect(state.run!.phase).not.toBe('error');timings.sort((a,b)=>a-b);console.log('BROWSER_STRESS '+JSON.stringify({project:info.project.name,moves,actions,revision:state.revision,clickToPersistP95Ms:timings[Math.ceil(timings.length*.95)-1]}));
});

test('touch drag uses the offset and persists a legal placement',async({page,context},info)=>{
 test.skip(info.project.name!=='mobile-chromium','CDP touch input is Chromium-specific');
 const s=blank();s.progress.reduced=true;newRun(s,'mint',0,123,'touch-drag');startStage(s);await seed(page,s);await page.getByRole('button',{name:'途中再開'}).click();
 const st=s.run!.stage,p=st.pieces[0]!,m=positions(st.core.board,p)[0];const piece=page.locator('[data-slot="0"] .mini'),board=page.locator('#board');await piece.scrollIntoViewIfNeeded();
 const a=await piece.boundingBox(),b=await board.boundingBox();if(!a||!b)throw Error('missing bounds');const cell=b.width/8;
 const w=Math.max(...p.cells.map(q=>q[0]))+1,h=Math.max(...p.cells.map(q=>q[1]))+1;
 const x=a.x+a.width/(2*w),y=a.y+a.height/(2*h),tx=b.x+(m.x+1)*cell,ty=b.y+(m.y+2)*cell;
 const cdp=await context.newCDPSession(page);const send=(type:'touchStart'|'touchMove'|'touchEnd'|'touchCancel',px=0,py=0)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x:px,y:py,id:0}]});
 await send('touchStart',x,y);await send('touchMove',tx,ty);await expect(page.locator('.drag-ghost')).toBeVisible();await send('touchCancel');await expect(page.locator('.drag-ghost')).toHaveCount(0);await expect(page.locator('[data-slot="0"]')).toBeEnabled();
 await send('touchStart',x,y);await send('touchMove',tx,ty);await expect(page.locator('.drag-ghost')).toBeVisible();await send('touchEnd');await expect(page.locator('[data-slot="0"]')).toBeDisabled();await page.reload();await page.getByRole('button',{name:'途中再開'}).click();await expect(page.locator('[data-slot="0"]')).toBeDisabled();
});
test('local HTTP compatibility without randomUUID',async({page},info)=>{
 test.skip(info.project.name!=='chromium','single representative browser');
 await page.addInitScript(()=>Object.defineProperty(Crypto.prototype,'randomUUID',{value:undefined,configurable:true}));
 await page.goto('./');await page.getByRole('button',{name:'新規開始'}).click();await page.getByRole('button',{name:'この条件で開始'}).click();await expect(page.getByText('遊び方',{exact:true})).toBeVisible();await page.getByRole('button',{name:'ステージ開始'}).click();await expect(page.locator('#board')).toBeVisible();
 const result=await page.evaluate(()=>new Promise<Save>((resolve,reject)=>{const req=indexedDB.open('block-bloom-no-adf',1);req.onsuccess=()=>{const db=req.result,q=db.transaction('state').objectStore('state').get('current');q.onsuccess=()=>{db.close();resolve(q.result);};q.onerror=()=>reject(q.error);};req.onerror=()=>reject(req.error);}));
 expect(result.run!.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test('initial blocks stay fixed across resume',async({page})=>{
 await page.goto('./');await page.getByRole('button',{name:'新規開始'}).click();await page.getByRole('button',{name:'この条件で開始'}).click();await page.getByRole('button',{name:'ステージ開始'}).click();await expect(page.locator('#board')).toBeVisible();
 const before=await readCurrent(page),st=before.run!.stage;expect(st.core.board.filter(c=>c===1)).toHaveLength(12);expect(completed(st.core.board)).toEqual({rows:[],cols:[]});expect(st.core.score).toBe(0);expect(st.core.moves).toBe(0);
 await page.reload();await page.getByRole('button',{name:'途中再開'}).click();await expect(page.locator('#board')).toBeVisible();expect((await readCurrent(page)).run!.stage).toEqual(st);
});

test('all character themes color the UI and Canvas consistently through resume',async({page},info)=>{
 test.skip(!['chromium','mobile-webkit'].includes(info.project.name),'representative desktop and mobile');
 const palette:Record<string,string>={mint:'#77D9B0',sol:'#FFB347',aqua:'#67C8FF',iris:'#A98CFF',rose:'#F08FB4'};
 await page.goto('./');await page.getByRole('button',{name:'新規開始'}).click();
 for(const [id,color] of Object.entries(palette)){
  await page.locator('[data-action="char:'+id+'"]').click();await expect(page.locator('html')).toHaveAttribute('data-theme',id);
  expect(await page.locator('html').evaluate(el=>el.style.getPropertyValue('--theme-block'))).toBe(color);
 }
 const painted=new Set<string>(),backgrounds=new Set<string>();
 for(const [id,color] of Object.entries(palette)){
  const s=blank();newRun(s,id,0,123,'theme-'+id);startStage(s);await seed(page,s);await page.getByRole('button',{name:'途中再開'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme',id);expect(await page.locator('html').evaluate(el=>el.style.getPropertyValue('--theme-block'))).toBe(color);
  const pixel=await page.locator('#board').evaluate((el:HTMLCanvasElement,i)=>{const cell=el.width/8;return Array.from(el.getContext('2d')!.getImageData(Math.floor((i%8+.5)*cell),Math.floor((Math.floor(i/8)+.5)*cell),1,1).data).join(',');},s.run!.stage.core.board.indexOf(1));
  painted.add(pixel);backgrounds.add(await page.locator('.hud').evaluate(el=>getComputedStyle(el).backgroundColor));
  expect(await page.locator('.mini .filled').first().evaluate(el=>getComputedStyle(el).backgroundImage)).toContain('linear-gradient');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
  await page.getByRole('button',{name:'ポーズ'}).click();await expect(page.locator('html')).toHaveAttribute('data-theme',id);await page.reload();await page.getByRole('button',{name:'途中再開'}).click();await expect(page.locator('html')).toHaveAttribute('data-theme',id);
 }
 expect(painted.size).toBe(5);expect(backgrounds.size).toBe(5);
});

test('clear reward effect and acquired ability notice do not duplicate on reload',async({page},info)=>{
 test.skip(info.project.name!=='chromium','representative browser');
 const s=fixture();const r=s.run!;r.stage.core.board.fill(0);for(let x=1;x<8;x++)r.stage.core.board[x]=1;r.stage.core.score=target(1,0)-10;r.stage.pieces=[SHAPES[0]];await seed(page,s);await page.getByRole('button',{name:'途中再開'}).click();await page.locator('[data-slot="0"]').click();const b=await page.locator('#board').boundingBox();if(!b)throw Error('no board');await page.locator('#board').click({position:{x:b.width/16,y:b.height/16}});
 await expect(page.locator('.celebration-banner')).toBeVisible();await expect(page.locator('.face-overlay')).toHaveAttribute('data-expression','happy');await expect(page.locator('.award-notice')).toContainText('クリア');
 await page.locator('.reward-card').first().click();await expect(page.locator('.award-notice')).toContainText('獲得');const after=await readCurrent(page);await page.reload();await page.getByRole('button',{name:'途中再開'}).click();expect((await readCurrent(page)).run!.stage).toEqual(after.run!.stage);await expect(page.locator('.award-notice')).toHaveCount(0);
});

test('multi-line reaction, score feedback and reduced motion keep the same saved result',async({page},info)=>{
 test.skip(info.project.name!=='chromium','representative browser');
 for(const reduced of [false,true]){
  const s=blank();s.progress.reduced=reduced;newRun(s,'mint',0,123,'reaction-'+reduced);startStage(s);const r=s.run!,st=r.stage;st.core.board.fill(0);for(let y=0;y<3;y++)for(let x=1;x<8;x++)st.core.board[y*8+x]=1;st.pieces=[SHAPES.find(p=>p.family==='triple'&&p.cells.some(([x,y])=>y===2))!];
  await seed(page,s);await page.getByRole('button',{name:'途中再開'}).click();await page.locator('[data-slot="0"]').click();const b=await page.locator('#board').boundingBox();if(!b)throw Error('no board');await page.locator('#board').click({position:{x:b.width/16,y:b.height/16}});
  await expect(page.locator('.sd-avatar')).toHaveAttribute('data-reaction','surprised');await expect(page.locator('.face-overlay')).toHaveAttribute('data-expression','surprised');if(reduced)await expect(page.locator('.board-feedback')).toBeHidden();else await expect(page.locator('.board-feedback')).toBeVisible();
  const saved=await readCurrent(page);expect(saved.run!.stage.core.lines).toBe(3);expect(saved.run!.stage.core.score).toBe(930);expect(saved.run!.stage.core.moves).toBe(1);await page.reload();await page.getByRole('button',{name:'途中再開'}).click();await expect(page.locator('.sd-avatar')).toHaveAttribute('data-reaction','normal');
 }
});
test('defeat shows a distinct expression and never changes the stored result',async({page},info)=>{
 test.skip(!['chromium','mobile-webkit'].includes(info.project.name),'representative browsers');
 const s=blank();newRun(s,'mint',0,123,'defeat');startStage(s);const r=s.run!;r.stage.core.board.fill(1);r.stage.pieces=[SHAPES[0]];settle(s);expect(r.outcome).toBe('lose');await seed(page,s);await page.getByRole('button',{name:'前回の結果'}).click();await expect(page.locator('.face-overlay')).toHaveAttribute('data-expression','defeat');expect((await readCurrent(page)).progress.history).toEqual(s.progress.history);
});
