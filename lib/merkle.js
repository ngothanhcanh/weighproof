// Gom nhiều phiếu vào 1 giao dịch: cây Merkle SHA-256 trên các dấu vân tay phiếu.
// Lá = sha256(0x00 || hash phiếu), nút = sha256(0x01 || trái || phải) — tách tiền tố để lá không giả làm nút được.
// Số lá lẻ: lá cuối đi thẳng lên tầng trên (không nhân đôi). verify.html làm y hệt.
const crypto = require('crypto');

const h = (prefix, ...parts) => crypto.createHash('sha256').update(Buffer.concat([Buffer.from([prefix]), ...parts.map(p => Buffer.from(p, 'hex'))])).digest('hex');
const leaf = ticketHash => h(0, ticketHash);
const node = (a, b) => h(1, a, b);

// Trả { root, proofs[i] } — proof = danh sách { side: 'L'|'R', hash } từ lá lên gốc.
const build = ticketHashes => {
  if (!ticketHashes.length) throw new Error('Không có phiếu nào');
  let level = ticketHashes.map(leaf);
  const proofs = ticketHashes.map(() => []);
  let pos = ticketHashes.map((_, i) => i);
  while (level.length > 1) {
    const next = [];
    for (let i = 0; i < level.length; i += 2) next.push(i + 1 < level.length ? node(level[i], level[i + 1]) : level[i]);
    pos = pos.map((p, t) => {
      const sib = p ^ 1;
      if (sib < level.length) proofs[t].push({ side: p % 2 ? 'L' : 'R', hash: level[sib] });
      return p >> 1;
    });
    level = next;
  }
  return { root: level[0], proofs };
};

const rootFromProof = (ticketHash, proof) => proof.reduce((acc, s) => (s.side === 'L' ? node(s.hash, acc) : node(acc, s.hash)), leaf(ticketHash));

module.exports = { build, rootFromProof };
