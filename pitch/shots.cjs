// Chụp slide (deck.html) + màn hình ứng dụng thật ra pitch/img/*.png (1920x1080)
const { chromium } = require('/Users/ngothanhcanh/Developer/script/dt-colwidth/node_modules/playwright-core');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(__dirname, 'img');
fs.mkdirSync(OUT, { recursive: true });
const done = p => p.waitForFunction(() => !document.getElementById('verdict').classList.contains('wait'), null, { timeout: 40000 });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + path.join(__dirname, 'deck.html'));
  for (const id of ['s1', 's2', 'sv', 's3', 's4', 's5', 's6']) await (await p.$('#' + id)).screenshot({ path: path.join(OUT, id + '.png') });
  // Ứng dụng: phóng to 1.5 lần cho dễ đọc trong video
  const a = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  const url = f => { const u = fs.readFileSync(path.join(ROOT, 'receipts', f), 'utf8').trim(); return 'file://' + path.join(ROOT, 'docs', 'verify.html') + u.slice(u.indexOf('#')); };
  await a.goto(url('DEMO-0001.url.txt')); await done(a);
  await a.screenshot({ path: path.join(OUT, 'app-ok.png') });
  await a.fill('input[data-f="net"]', '21040'); await a.click('#recheck'); await done(a);
  await a.evaluate(() => window.scrollTo(0, 0));
  await a.screenshot({ path: path.join(OUT, 'app-bad.png') });
  await a.evaluate(() => document.querySelector('input[data-f="net"]').scrollIntoView({ block: 'center' }));
  await a.screenshot({ path: path.join(OUT, 'app-bad-field.png') });
  const sig = JSON.parse(fs.readFileSync(path.join(ROOT, 'receipts', 'DEMO-0001.json'))).signature;
  const e = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  await e.goto(`https://explorer.solana.com/tx/${sig}?cluster=devnet`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await e.waitForTimeout(9000);
  await e.screenshot({ path: path.join(OUT, 'explorer.png') });
  await b.close();
  console.log(fs.readdirSync(OUT).join(' '));
})();
