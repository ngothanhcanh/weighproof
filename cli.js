#!/usr/bin/env node
// WeighProof CLI
//   node cli.js init                      tạo khoá trạm cân + xin SOL thử nghiệm (devnet)
//   node cli.js anchor <phiếu.json ...>   ghi dấu vân tay từng phiếu lên Solana (1 giao dịch/phiếu) → biên nhận + mã QR trong receipts/
//   node cli.js batch <phiếu.json ...>    gom cả lô vào 1 giao dịch (gốc Merkle) → mỗi phiếu có bằng chứng riêng
//   node cli.js verify <biên-nhận.json>   kiểm tra phiếu (có thể đã bị sửa) với dấu vân tay trên chuỗi
//   node cli.js qr <biên-nhận.json ...>   in lại mã QR / link (vd đổi WP_VERIFY_URL sang trang đã đăng), không ghi lại lên chuỗi
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const { withSalt, fingerprint, memoText, batchMemoText, parseMemo } = require('./lib/ticket');
const merkle = require('./lib/merkle');
const chain = require('./lib/chain');

const RECEIPTS = path.join(__dirname, 'receipts');
const VERIFY_URL = process.env.WP_VERIFY_URL || 'verify.html';

const b64url = s => Buffer.from(s, 'utf8').toString('base64url');

const init = async () => {
  const st = chain.createStation();
  console.log('Trạm cân:', st.publicKey.toBase58());
  let bal = await chain.balance(st.publicKey);
  if (bal < 0.05) {
    try { await chain.airdrop(st.publicKey, 1); } catch (e) { console.log('Xin SOL thử nghiệm thất bại (faucet giới hạn) — xin tay ở https://faucet.solana.com:', e.message); }
    bal = await chain.balance(st.publicKey);
  }
  console.log('Số dư:', bal, 'SOL', chain.RPC.includes('devnet') ? '(devnet, không phải tiền thật)' : '');
};

const writeReceipt = async receipt => {
  fs.mkdirSync(RECEIPTS, { recursive: true });
  const base = path.join(RECEIPTS, receipt.ticket.ticketNo);
  fs.writeFileSync(`${base}.json`, JSON.stringify(receipt, null, 2));
  const payload = { t: receipt.ticket, s: receipt.signature, k: receipt.station, c: receipt.cluster };
  if (receipt.proof) payload.p = receipt.proof.map(x => x.side + x.hash);
  const url = `${VERIFY_URL}#${b64url(JSON.stringify(payload))}`;
  await QRCode.toFile(`${base}.png`, url, { width: 360, margin: 1 });
  fs.writeFileSync(`${base}.url.txt`, url + '\n');
};

const cluster = () => (chain.RPC.includes('devnet') ? 'devnet' : 'mainnet-beta');
const readTickets = files => files.map(f => withSalt(JSON.parse(fs.readFileSync(f, 'utf8'))));

const anchor = async files => {
  const st = chain.loadStation();
  for (const ticket of readTickets(files)) {
    const hash = fingerprint(ticket);
    const sig = await chain.writeMemo(st, memoText(ticket));
    await writeReceipt({ ticket, hash, signature: sig, station: st.publicKey.toBase58(), cluster: cluster() });
    console.log(`✓ ${ticket.ticketNo}  ${hash.slice(0, 16)}…  ${chain.explorer(sig)}`);
  }
};

const batch = async files => {
  const st = chain.loadStation();
  const tickets = readTickets(files);
  const hashes = tickets.map(fingerprint);
  const { root, proofs } = merkle.build(hashes);
  const sig = await chain.writeMemo(st, batchMemoText(tickets.length, root));
  for (const [i, ticket] of tickets.entries()) {
    await writeReceipt({ ticket, hash: hashes[i], signature: sig, station: st.publicKey.toBase58(), cluster: cluster(), batchRoot: root, proof: proofs[i] });
  }
  console.log(`✓ Lô ${tickets.length} phiếu · gốc ${root.slice(0, 16)}… · 1 giao dịch: ${chain.explorer(sig)}`);
};

const verify = async file => {
  const r = JSON.parse(fs.readFileSync(file, 'utf8'));
  const onchain = await chain.readMemo(r.signature);
  if (!onchain || !onchain.memo) return console.log('✗ Không tìm thấy giao dịch / memo trên chuỗi');
  const m = parseMemo(onchain.memo);
  const now = fingerprint(r.ticket);
  const okHash = m && (m.root ? merkle.rootFromProof(now, r.proof || []) === m.root : m.hash === now);
  const okSigner = onchain.signers.includes(r.station);
  console.log(`Phiếu ${r.ticket.ticketNo} · ghi lúc ${new Date(onchain.blockTime * 1000).toLocaleString('vi-VN')} · trạm ${r.station.slice(0, 8)}…`);
  console.log(okSigner ? '✓ Đúng trạm cân đã ký' : '✗ Người ký không phải trạm cân này');
  console.log(okHash ? '✓ KHỚP — phiếu chưa bị sửa' : `✗ KHÔNG KHỚP — phiếu đã bị sửa (chuỗi: ${m && (m.root || m.hash).slice(0, 16)}…, hiện tại: ${now.slice(0, 16)}…)`);
  process.exitCode = okHash && okSigner ? 0 : 2;
};

(async () => {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === 'init') return init();
  if (cmd === 'anchor' && args.length) return anchor(args);
  if (cmd === 'batch' && args.length) return batch(args);
  if (cmd === 'verify' && args[0]) return verify(args[0]);
  if (cmd === 'qr' && args.length) return Promise.all(args.map(f => writeReceipt(JSON.parse(fs.readFileSync(f, 'utf8')))));
  console.log('Dùng: node cli.js init | anchor <phiếu.json ...> | batch <phiếu.json ...> | verify <biên-nhận.json> | qr <biên-nhận.json ...>');
})().catch(e => { console.error('Lỗi:', e.message); process.exitCode = 1; });
