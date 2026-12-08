// Dấu vân tay phiếu cân: SHA-256 của chuỗi chuẩn hoá (thứ tự trường cố định + muối ngẫu nhiên).
// verify.html làm y hệt trong trình duyệt — sửa FIELDS ở đây thì sửa cả bên đó.
const crypto = require('crypto');

const FIELDS = ['ticketNo', 'station', 'plate', 'product', 'gross', 'tare', 'net', 'unit', 'timeIn', 'timeOut', 'salt'];

// Muối 16 byte: phiếu cân ít biến (biển số, số cân) nên không có muối thì đoán ngược ra được từ dấu vân tay công khai.
const withSalt = t => (t.salt ? t : { ...t, salt: crypto.randomBytes(16).toString('hex') });

const canonical = t => {
  const miss = FIELDS.filter(f => t[f] === undefined || t[f] === null || t[f] === '');
  if (miss.length) throw new Error(`Phiếu ${t.ticketNo || '?'} thiếu trường: ${miss.join(', ')}`);
  if (Number(t.gross) - Number(t.tare) !== Number(t.net)) throw new Error(`Phiếu ${t.ticketNo}: net ≠ gross − tare`);
  return JSON.stringify(FIELDS.map(f => String(t[f])));
};

const fingerprint = t => crypto.createHash('sha256').update(canonical(t), 'utf8').digest('hex');

// Nội dung ghi lên chuỗi (Memo): WP1|<số phiếu>|<sha256>. Không có dữ liệu thô nào lên chuỗi.
const memoText = t => `WP1|${t.ticketNo}|${fingerprint(t)}`;
// Lô: WPB1|<số phiếu>|<gốc Merkle> — 1 giao dịch cho cả lô, mỗi phiếu giữ bằng chứng Merkle riêng.
const batchMemoText = (count, root) => `WPB1|${count}|${root}`;
const parseMemo = s => {
  const m = /WP1\|([^|]+)\|([0-9a-f]{64})/.exec(s || '');
  if (m) return { ticketNo: m[1], hash: m[2] };
  const b = /WPB1\|(\d+)\|([0-9a-f]{64})/.exec(s || '');
  return b && { batch: Number(b[1]), root: b[2] };
};

module.exports = { FIELDS, withSalt, canonical, fingerprint, memoText, batchMemoText, parseMemo };
