// Dựng trang chủ GitHub Pages: docs/index.html + docs/demo/*.png từ receipts/ (phiếu giả lập).
// Chạy sau `WP_VERIFY_URL=<trang>/verify.html node cli.js qr receipts/*.json`.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), REC = path.join(ROOT, 'receipts'), DOCS = path.join(ROOT, 'docs'), DEMO = path.join(DOCS, 'demo');
fs.mkdirSync(DEMO, { recursive: true });
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const rows = fs.readdirSync(REC).filter(f => f.endsWith('.json')).sort().map(f => {
  const r = JSON.parse(fs.readFileSync(path.join(REC, f), 'utf8')), no = r.ticket.ticketNo;
  fs.copyFileSync(path.join(REC, `${no}.png`), path.join(DEMO, `${no}.png`));
  const url = fs.readFileSync(path.join(REC, `${no}.url.txt`), 'utf8').trim();
  const link = 'verify.html' + url.slice(url.indexOf('#'));
  return `<a class="t" href="${esc(link)}"><img src="demo/${esc(no)}.png" alt="QR ${esc(no)}"><b>${esc(no)}</b><span>${esc(r.ticket.net)} ${esc(r.ticket.unit)} net · ${r.proof ? 'batch' : 'single'} tx</span></a>`;
});
fs.writeFileSync(path.join(DOCS, 'index.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>WeighProof — tamper-proof weighbridge tickets on Solana</title>
<style>
  body{margin:0;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1c2321;background:#f6f8f7}
  main{max-width:900px;margin:0 auto;padding:32px 20px 60px}
  h1{font-size:30px;margin:0 0 6px} p{color:#5d6b66;margin:0 0 14px} a{color:#14532d}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px;margin-top:22px}
  .t{display:flex;flex-direction:column;gap:4px;background:#fff;border:1px solid #d9e0dc;border-radius:12px;padding:14px;text-decoration:none;color:inherit}
  .t:hover{border-color:#14532d} .t img{width:100%;height:auto} .t span{color:#5d6b66;font-size:14px}
</style></head><body><main>
<h1>WeighProof</h1>
<p>Tamper-proof weighbridge tickets on Solana. Each ticket's salted SHA-256 fingerprint is written to Solana by the weighbridge station; anyone can scan the QR code on the printed ticket and check it in the browser — no wallet, no login.</p>
<p>Demo tickets below are <b>simulated</b> and recorded on <b>Solana devnet</b>. Open one, then edit a field (e.g. net weight) to see it fail. · <a href="https://github.com/ngothanhcanh/weighproof">Source code</a></p>
<div class="grid">
${rows.join('\n')}
</div>
</main></body></html>
`);
console.log(`docs/index.html + ${rows.length} QR`);
