import { test,expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
test('public demo is mobile, anonymous, isolated and makes no API requests', async ({page,browser})=>{
  const external:string[]=[];
  page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:5175/'))external.push(new URL(r.url()).origin);});
  await page.goto('/');
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await expect(page.locator('.gift-box')).toHaveCount(25);
  await expect(page.locator('.speech-bubble')).toBeVisible();
  for(let n=0;n<12&&await page.locator('.speech-bubble').count();n++)await page.locator('.speech-bubble').click();
  await page.locator('[data-day="2"]').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByText('Inverno',{exact:true}).click();
  await page.getByRole('button',{name:'È la mia risposta!'}).click();
  await expect(page.locator('.budget-counter')).toHaveAttribute('aria-label','Il budget del tuo regalo: 5 euro');
  const other=await browser.newContext();
  const visitor=await other.newPage();await visitor.goto('http://127.0.0.1:5175/admin');
  await expect(visitor.locator('.gift-box')).toHaveCount(25);
  await expect(visitor.locator('.budget-counter')).toHaveAttribute('aria-label','Il budget del tuo regalo: 0 euro');
  await expect(visitor.getByRole('textbox')).toHaveCount(0);await other.close();
  await page.getByRole('button',{name:'Ricomincia',exact:true}).first().click();
  await expect(page.locator('.budget-counter')).toHaveAttribute('aria-label','Il budget del tuo regalo: 0 euro');
  await page.reload();await expect(page.locator('.gift-box')).toHaveCount(25);
  for(const width of [320,390,1440]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await mkdir('docs/screenshots',{recursive:true});await page.screenshot({path:`docs/screenshots/demo-${width}.png`,fullPage:true});}
  expect(external).toEqual([]);
  expect(await page.evaluate(()=>localStorage.length)).toBe(0);
});
