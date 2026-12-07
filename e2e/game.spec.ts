import {test,expect} from '@playwright/test';
test('start, place, pause, resume after reload',async({page})=>{
 await page.goto('/');await expect(page.getByRole('heading',{name:'Block Bloom'})).toBeVisible();
 await page.getByRole('button',{name:'新規開始'}).click();await page.getByRole('button',{name:'この条件で開始'}).click();await page.getByRole('button',{name:'ステージ開始'}).click();
 await expect(page.locator('#board')).toBeVisible();
 const p=page.locator('[data-slot="0"]');await p.click();const b=await page.locator('#board').boundingBox();if(!b)throw Error('no board');await page.locator('#board').click({position:{x:b.width/16,y:b.height/16}});
 await expect(p).toBeDisabled();
 await page.getByRole('button',{name:'ポーズ'}).click();await page.getByRole('button',{name:'タイトルへ（保存済み）'}).click();await page.reload();await page.getByRole('button',{name:'途中再開'}).click();await expect(page.locator('#board')).toBeVisible();await expect(p).toBeDisabled();
 const over=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);expect(over).toBe(false);
});
test('book and setting',async({page})=>{await page.goto('/');await page.getByRole('button',{name:'能力図鑑'}).click();await expect(page.getByText('解放 24 / 30')).toBeVisible();await expect(page.locator('.book .ability')).toHaveCount(30);await page.getByRole('button',{name:'戻る'}).click();await page.getByRole('button',{name:'設定'}).click();await page.locator('#reduce').check();await expect(page.locator('html')).toHaveClass(/reduced/);await page.reload();await expect(page.locator('html')).toHaveClass(/reduced/);});

test('stale tab cannot overwrite a newer save',async({page,context})=>{
 await page.goto('/');const other=await context.newPage();await other.goto('/');
 await page.getByRole('button',{name:'新規開始'}).click();await other.getByRole('button',{name:'新規開始'}).click();
 await page.getByRole('button',{name:'この条件で開始'}).click();await expect(page.getByRole('button',{name:'ステージ開始'})).toBeVisible();
 await other.getByRole('button',{name:'この条件で開始'}).click();await expect(other.getByRole('alert')).toContainText('保存できません');
 await other.getByRole('button',{name:'保存済みに戻る'}).click();await other.getByRole('button',{name:'途中再開'}).click();await expect(other.getByRole('button',{name:'ステージ開始'})).toBeVisible();
});
test('invalid save is preserved until confirmed backup',async({page})=>{
 await page.goto('/');await expect(page.getByRole('heading',{name:'Block Bloom'})).toBeVisible();
 await page.evaluate(()=>new Promise<void>((resolve,reject)=>{const req=indexedDB.open('block-bloom-no-adf',1);req.onsuccess=()=>{const db=req.result,tx=db.transaction('state','readwrite');tx.objectStore('state').put({version:999,marker:'keep'},'current');tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>reject(tx.error);};req.onerror=()=>reject(req.error);}));
 await page.reload();await expect(page.getByText('保存データを読み込めません',{exact:false})).toBeVisible();
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'破損データを退避して新規開始'}).click();
 await expect(page.getByRole('button',{name:'新規開始',exact:true})).toBeVisible();
 const keys=await page.evaluate(()=>new Promise<IDBValidKey[]>((resolve,reject)=>{const req=indexedDB.open('block-bloom-no-adf',1);req.onsuccess=()=>{const db=req.result,q=db.transaction('state').objectStore('state').getAllKeys();q.onsuccess=()=>{db.close();resolve(q.result);};q.onerror=()=>reject(q.error);};req.onerror=()=>reject(req.error);}));
 expect(keys.some(k=>typeof k==='string'&&k.startsWith('backup:'))).toBe(true);
});
