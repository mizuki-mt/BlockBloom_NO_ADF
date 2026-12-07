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
