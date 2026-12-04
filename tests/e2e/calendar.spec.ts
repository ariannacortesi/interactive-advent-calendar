import { test, expect, request, type APIRequestContext, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const base = 'http://127.0.0.1:5174';
let admin: APIRequestContext;
async function rpc(api: APIRequestContext, name: string, args = {}) { const r = await api.post(`${base}/local-api/rpc/${name}`, { data: args, headers: { Origin: base } }); expect(r.ok(), await r.text()).toBeTruthy(); return r.json(); }
async function login(page: Page, role = 'player') { await page.request.post(`${base}/local-api/login`, { data: { role }, headers: { Origin: base } }); }
async function dismissSpeech(page: Page) { await expect(page.locator('.speech-bubble')).toBeVisible(); for (let i = 0; i < 12 && await page.locator('.speech-bubble').count(); i++) await page.locator('.speech-bubble').click(); }
async function unlock(day: number) { await rpc(admin, 'admin_action', { p_action: 'unlock', p_payload: { day, reason: 'Collaudo browser' } }); }
async function ready(page: Page) { await login(page); await page.goto('/'); await expect(page.locator('.gift-box')).toHaveCount(25); await dismissSpeech(page); }
async function open(page: Page, day: number) { await page.locator(`[data-day="${day}"]`).click(); await expect(page.getByRole('dialog')).toBeVisible(); await expect(page.locator('.letter-loading')).toHaveCount(0); }
test.beforeAll(async () => { admin = await request.newContext({ baseURL: base, extraHTTPHeaders: { Origin: base } }); await admin.post('/local-api/login', { data: { role: 'admin' } }); await mkdir('docs/screenshots', { recursive: true }); });
test.beforeEach(async () => { await rpc(admin, 'admin_action', { p_action: 'reset_all', p_payload: { confirm: true, reason: 'Nuovo test browser' } }); const d = await rpc(admin, 'admin_dashboard'); for (const day of d.days) if (day.unlockDate !== `2099-12-${String(day.day).padStart(2,'0')}`) await rpc(admin, 'admin_save_day', { p_day: { ...day, unlockDate: `2099-12-${String(day.day).padStart(2,'0')}`, timeLimit: day.timeLimit ? (day.day === 2 ? 60 : day.timeLimit) : null } }); });
test.afterAll(async () => { await admin.dispose(); });

test('invito, introduzione persistente, pacchetti futuri, ruoli e sessione', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('/'); await page.screenshot({ path: 'docs/screenshots/login-mobile.png', fullPage: true });
  await page.getByRole('button', { name: 'Apri il tuo invito' }).click();
  await expect(page.locator('.gift-box')).toHaveCount(25); await dismissSpeech(page);
  const state = await rpc(page.request, 'game_state'); expect(state.introSeen).toBe(true);
  await page.locator('[data-day="25"]').click(); await expect(page.locator('.speech-bubble')).toContainText('Questo pacchetto si aprirà nei prossimi giorni.');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect((await page.request.post('/local-api/rpc/admin_dashboard', { data: {}, headers: { Origin: base } })).status()).toBe(400);
  await page.goto('/admin'); await expect(page.getByRole('heading', { name: 'Questo laboratorio è riservato ad Admin.' })).toBeVisible();
  await page.goto('/'); await expect(page.locator('.speech-bubble')).toHaveCount(0);
  await page.getByRole('button', { name: 'Chiudi il libro' }).click(); await expect(page.getByRole('button', { name: 'Apri il tuo invito' })).toBeVisible();
  await page.getByRole('button', { name: 'Apri il tuo invito' }).click(); await expect(page.locator('.gift-box')).toHaveCount(25); await expect(page.locator('.speech-bubble')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('apertura prima del timer, refresh, risposta corretta e ricompensa unica', async ({ page }) => {
  await unlock(2); await ready(page); await page.emulateMedia({ reducedMotion: 'no-preference' });
  const start = Date.now(); const response = page.waitForResponse(r => r.url().endsWith('/rpc/open_day'));
  await open(page, 2); const initial = await (await response).json(); expect(Date.now() - start).toBeGreaterThan(1400); expect(initial.solution).toBeUndefined();
  const initialOrder = await page.locator('.quiz-option').allTextContents();
  await page.waitForTimeout(1200); await page.reload();
  await expect(page.getByRole('dialog')).toBeVisible(); await expect(page.locator('.quiz-option')).toHaveCount(4);
  expect(await page.locator('.quiz-option').allTextContents()).toEqual(initialOrder);
  expect((await rpc(page.request, 'open_day', { p_day: 2 })).deadline).toBe(initial.deadline);
  await page.getByText('Inverno', { exact: true }).click(); await page.getByRole('button', { name: 'È la mia risposta!' }).click();
  await expect(page.locator('.quiz-result')).toContainText('Altri 5 €');
  await expect(page.getByRole('dialog')).toHaveCount(0); await expect(page.locator('.budget-counter')).toHaveAttribute('aria-label', 'Il budget del tuo regalo: 5 euro');
  expect((await rpc(page.request, 'game_state')).budget).toBe(5);
  await open(page, 2); await expect(page.locator('.quiz-result')).toBeVisible(); await page.waitForTimeout(1700); await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('button', { name: 'È la mia risposta!' })).toHaveCount(0);
});

test('attività, errore, ordinamento con pulsanti e timer scaduto', async ({ page }) => {
  for (const day of [1,3,11,18]) await unlock(day);
  const data = await rpc(admin, 'admin_dashboard'); const day18 = data.days.find((x: any) => x.day === 18);
  await rpc(admin, 'admin_save_day', { p_day: { ...day18, timeLimit: 5 } });
  await ready(page); await open(page, 1); await expect(page.locator('.letter-body')).toContainText('biscotti'); await expect(page.getByRole('timer')).toHaveCount(0);
  await page.screenshot({ path: 'docs/screenshots/letter-mobile.png' }); await page.getByRole('button', { name: 'Custodisci la letterina' }).click(); await expect(page.getByRole('dialog')).toHaveCount(0);
  await open(page,3); await page.getByText('Rosso', { exact: true }).click(); await page.getByRole('button', { name: 'È la mia risposta!' }).click(); await expect(page.locator('.quiz-result')).toContainText('Blu'); await page.getByRole('button', { name: 'Custodisci la letterina' }).click(); await expect(page.getByRole('dialog')).toHaveCount(0);
  await open(page,11); const labels = await page.locator('.rank-label').allTextContents(); await page.getByRole('button', { name: `Sposta ${labels[1]} su`, exact: true }).click(); expect((await page.locator('.rank-label').allTextContents())[0]).toBe(labels[1]);
  await page.screenshot({ path: 'docs/screenshots/ranking-mobile.png' });
  await page.getByRole('button', { name: 'È la mia risposta!' }).click(); await expect(page.locator('.quiz-result')).toBeVisible();
  if (await page.getByRole('button', { name: 'Custodisci la letterina' }).count()) await page.getByRole('button', { name: 'Custodisci la letterina' }).click(); await expect(page.getByRole('dialog')).toHaveCount(0);
  await open(page,18); await expect(page.locator('.quiz-result')).toContainText('Il tempo è volato via', { timeout: 12000 }); await expect(page.getByRole('radio').first()).toBeDisabled();
  expect((await rpc(page.request, 'game_state')).days.find((x: any) => x.day === 18).status).toBe('expired');
});

test('admin, editor, preview isolata, 320px e finale Natale', async ({ page }) => {
  await login(page,'admin'); await page.goto('/admin'); await expect(page.getByRole('heading', { name: 'Il laboratorio di Admin' })).toBeVisible();
  await page.getByRole('button', { name: 'Prova il calendario' }).click(); await expect(page.locator('.gift-box')).toHaveCount(25); await dismissSpeech(page);
  await page.screenshot({ path: 'docs/screenshots/preview-mobile.png', fullPage: true });
  await page.setViewportSize({ width: 320, height: 740 });
  await expect(page.locator('.gift-box')).toHaveCount(25);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  for (const box of await page.locator('.gift-box').all()) { await expect(box).toBeVisible(); const bounds = await box.boundingBox(); expect(bounds!.width).toBeGreaterThanOrEqual(44); expect(bounds!.height).toBeGreaterThanOrEqual(44); }
  await page.screenshot({ path: 'docs/screenshots/preview-320.png', fullPage: true });
  await open(page,25); await page.getByRole('button', { name: 'Custodisci la letterina' }).click(); await expect(page.locator('.elf-character')).toHaveAttribute('data-expression','waving'); await expect(page.locator('.christmas-ending')).toHaveCount(1);
  expect((await rpc(admin,'admin_dashboard')).stats.opened).toBe(0);
  await page.setViewportSize({ width: 1440, height: 1000 }); await expect(page.locator('.speech-bubble')).toBeVisible();
});

test('trascinamento touch reale e riconnessione senza perdita del tentativo', async ({ page, context }) => {
  await unlock(11); await ready(page); await open(page,11);
  const initial = await page.locator('.rank-label').allTextContents();
  const handle = await page.locator('.drag-handle').first().boundingBox();
  const target = await page.locator('.ranking-item').nth(2).boundingBox();
  const cdp = await context.newCDPSession(page);
  const x = handle!.x + handle!.width / 2, y = handle!.y + handle!.height / 2;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for(let step=1;step<=8;step++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + (target!.y + target!.height / 2 - y) * step / 8 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('.rank-label').nth(2)).toHaveText(initial[0]);
  const before = await rpc(page.request,'open_day',{p_day:11});
  await context.setOffline(true); await expect(page.locator('.connection-note')).toBeVisible();
  await context.setOffline(false); await expect(page.locator('.connection-note')).toHaveCount(0);
  const after = await rpc(page.request,'open_day',{p_day:11}); expect(after.deadline).toBe(before.deadline); expect(after.attemptId).toBe(before.attemptId);
});

test('composizione giocatore leggibile a 320px e su desktop', async ({ page, browser }) => {
  for(let day=1;day<=25;day++) await unlock(day);
  await ready(page); await page.evaluate(() => scrollTo(0,0));
  await page.screenshot({ path: 'docs/screenshots/calendar-mobile.png', fullPage: true });
  await page.setViewportSize({width:320,height:740});
  await expect(page.locator('.scene-heading')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.locator('.gift-number').first().evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(14);
  await page.screenshot({ path: 'docs/screenshots/calendar-320.png', fullPage: true });
  const desktop = await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  const p = await desktop.newPage(); await login(p); await p.goto('/'); await expect(p.locator('.gift-box')).toHaveCount(25);
  await p.getByRole('button',{name:"Rileggi il messaggio dell'elfo"}).click();
  const bounds = await p.locator('.speech-bubble').boundingBox(); expect(bounds!.width).toBeGreaterThan(200);
  await p.screenshot({path:'docs/screenshots/calendar-desktop.png',fullPage:true});
  await desktop.close();
});

test('editor con anteprima, salvataggio, rettifica confermata e registro', async ({ page }) => {
  await login(page,'admin'); await page.goto('/admin');
  await page.getByRole('button',{name:'Le 25 lettere',exact:true}).click();
  await page.getByLabel('Titolo',{exact:true}).fill('Biscotti e piccoli segreti');
  await expect(page.getByRole('complementary',{name:'Anteprima della lettera prima del salvataggio'})).toContainText('Biscotti e piccoli segreti');
  await page.getByRole('button',{name:'Salva la lettera'}).click();
  await expect(page.locator('.admin-form-actions')).toContainText('Versione salvata');
  expect((await rpc(admin,'admin_dashboard')).days[0].title).toBe('Biscotti e piccoli segreti');
  await page.getByLabel('Titolo',{exact:true}).fill('Modifica non salvata');
  await page.getByRole('button',{name:'I suoi progressi',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Ci sono modifiche non salvate'})).toBeVisible();
  await page.getByRole('button',{name:'Scarta le modifiche e continua'}).click();
  await page.getByRole('button',{name:'Registra una rettifica',exact:true}).click();
  await page.getByLabel('Importo in euro interi, negativo per sottrarre').fill('5');
  await page.getByLabel('Motivo, conservato nel registro').fill('Prova della rettifica tracciata');
  await page.getByLabel('Scrivi CONFERMO per continuare').fill('CONFERMO');
  await page.getByRole('button',{name:'Registra la rettifica',exact:true}).click();
  await expect(page.getByText('Operazione registrata. Il riepilogo è aggiornato.')).toBeVisible();
  expect((await rpc(admin,'admin_dashboard')).stats.budget).toBe(5);
  await page.getByRole('button',{name:'Registro',exact:true}).click();
  await expect(page.locator('.admin-audit-list')).toContainText('Prova della rettifica tracciata');
  await page.getByRole('button',{name:'I suoi progressi',exact:true}).click();
  await page.evaluate(() => scrollTo(0,0));
  await page.screenshot({path:'docs/screenshots/admin-mobile.png'});
});
