// Dựng pitch deck WeighProof (.pptx, chữ sửa được) — ghi chú người nói: lời tiếng Anh + nghĩa tiếng Việt.
// NODE_PATH=~/Developer/script/slide-tram-can/node_modules node pitch/build-pptx.cjs
const path = require('path');
const pptxgen = require('pptxgenjs');
const { applyTheme } = require(process.env.PPTX_SKILL + '/scripts/apply_theme.js');

const IMG = path.join(__dirname, 'img');
const OUT = path.join(__dirname, 'WeighProof-pitch.pptx');
const THEME = {
  name: 'WeighProof',
  headFontFace: 'Calibri', bodyFontFace: 'Calibri',
  colors: { dk1: '16201C', lt1: 'FFFFFF', dk2: '14532D', lt2: 'EEF3F0', accent1: '1D7A4F', accent2: 'B3261E', accent3: 'E5F4EC', accent4: 'FBE9E7', accent5: '56655F', accent6: 'D5DDD9', hlink: '1D7A4F', folHlink: '14532D' },
};

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = 'WeighProof — pitch';
pres.author = 'Ngo Thanh Canh';
const C = pres.SchemeColor;

pres.defineSlideMaster({
  title: 'WP_DARK',
  background: { color: C.text2 },
  objects: [{ text: { text: 'WeighProof', options: { x: 0.7, y: 6.85, w: 4, h: 0.35, fontSize: 12, bold: true, color: C.accent3, isTextBox: true, margin: 0 } } }],
  placeholders: [],
});
pres.defineSlideMaster({
  title: 'WP_CONTENT',
  background: { color: C.background2 },
  objects: [{ text: { text: 'WeighProof', options: { x: 0.7, y: 6.85, w: 4, h: 0.35, fontSize: 12, bold: true, color: C.text2, isTextBox: true, margin: 0 } } }],
  slideNumber: { x: 12.1, y: 6.85, w: 0.6, h: 0.35, fontSize: 12, color: C.accent5, align: 'right' },
});
// Dòng nhỏ + tiêu đề cùng vị trí trên mọi slide nội dung
const head = (s, kicker, title) => {
  s.addText(kicker, { x: 0.7, y: 0.55, w: 11.9, h: 0.4, fontSize: 14, bold: true, color: C.accent1, charSpacing: 2, isTextBox: true, margin: 0, objectName: 'kicker' });
  s.addText(title, { x: 0.7, y: 0.95, w: 11.9, h: 1.3, fontSize: 36, bold: true, color: C.text1, isTextBox: true, margin: 0, valign: 'top', objectName: 'title' });
};

const card = (s, x, y, w, h, name) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: C.background1 }, line: { color: C.accent6, width: 1 }, objectName: name });
const notes = (s, en, vi) => s.addNotes(`SAY (EN):\n${en}\n\nNGHĨA (VI):\n${vi}`);

// 1 — Tiêu đề
pres.addSection({ title: 'Opening' });
let s = pres.addSlide({ masterName: 'WP_DARK', sectionTitle: 'Opening' });
s.addText('BUILD STATION · WINTER CHALLENGE · SUPERTEAM VIETNAM', { x: 0.7, y: 1.6, w: 11.9, h: 0.4, fontSize: 14, bold: true, color: C.accent3, charSpacing: 2, isTextBox: true, margin: 0 });
s.addText('WeighProof', { x: 0.7, y: 2.1, w: 11.9, h: 1.3, fontSize: 60, bold: true, color: C.background1, isTextBox: true, margin: 0 });
s.addText('Tamper-proof weighbridge tickets on Solana. Every truck weighing gets a fingerprint on chain, so anyone can prove a ticket was never edited.', { x: 0.7, y: 3.55, w: 9.6, h: 1.3, fontSize: 22, color: C.background1, isTextBox: true, margin: 0, valign: 'top' });
s.addText('Ngo Thanh Canh · Ho Chi Minh City', { x: 0.7, y: 5.6, w: 8, h: 0.4, fontSize: 16, color: C.accent3, isTextBox: true, margin: 0 });
notes(s, 'Hello, I am Canh. This is WeighProof: tamper-proof weighbridge tickets on Solana.', 'Xin chào, tôi là Cảnh. Đây là WeighProof: phiếu cân không thể sửa, lưu dấu vân tay trên Solana.');

// 2 — Vấn đề
pres.addSection({ title: 'Problem' });
s = pres.addSlide({ masterName: 'WP_CONTENT', sectionTitle: 'Problem' });
head(s, 'THE PROBLEM', 'The weighing ticket decides who gets paid, and anyone with database access can change it');
[['30 t → 10 t', 'A truck is weighed full on the way in and empty on the way out. The difference is what the supplier is paid for.'],
 ['+1 t', 'Edit one number in the local database and the payment changes. Nobody outside the factory can tell.'],
 ['Disputes', 'Drivers, suppliers and auditors only see paper, so settling a disagreement means trusting the factory\'s own records.']].forEach(([big, txt], i) => {
  const x = 0.7 + i * 4.07;
  card(s, x, 2.75, 3.75, 3.6, `problem-card-${i + 1}`);
  s.addText(big, { x: x + 0.35, y: 3.05, w: 3.1, h: 0.9, fontSize: 36, bold: true, color: i === 1 ? C.accent2 : C.text2, isTextBox: true, margin: 0 });
  s.addText(txt, { x: x + 0.35, y: 4.05, w: 3.1, h: 2.0, fontSize: 16, color: C.accent5, isTextBox: true, margin: 0, valign: 'top' });
});
notes(s, 'In a factory, the weighing ticket decides how much a supplier is paid. But it lives in a local database, and anyone with access can change a number. Outsiders cannot tell.',
  'Ở nhà máy, phiếu cân quyết định trả nhà cung cấp bao nhiêu tiền. Nhưng phiếu nằm trong cơ sở dữ liệu nội bộ, ai có quyền đều sửa được số, người ngoài không biết.');

// 3 — Cách làm
pres.addSection({ title: 'Solution' });
s = pres.addSlide({ masterName: 'WP_CONTENT', sectionTitle: 'Solution' });
head(s, 'HOW IT WORKS', 'Fingerprint on chain, data stays private');
[['Weigh', 'After the second weighing, the station builds the ticket record plus a random salt.'],
 ['Anchor', 'It writes only a SHA-256 fingerprint to Solana, signed by the station key. A fraction of a cent per ticket.'],
 ['Verify', 'Anyone scans the QR code on the printed ticket. The browser recomputes the fingerprint and checks it against Solana, with no wallet and no login.']].forEach(([h, txt], i) => {
  const y = 2.45 + i * 1.4;
  s.addShape(pres.shapes.OVAL, { x: 0.7, y, w: 0.8, h: 0.8, fill: { color: C.text2 }, line: { color: C.text2 }, objectName: `step-dot-${i + 1}` });
  s.addText(String(i + 1), { x: 0.7, y, w: 0.8, h: 0.8, fontSize: 24, bold: true, color: C.background1, align: 'center', valign: 'middle', isTextBox: true, margin: 0 });
  s.addText(h, { x: 1.8, y: y - 0.02, w: 10.5, h: 0.45, fontSize: 22, bold: true, color: C.text1, isTextBox: true, margin: 0 });
  s.addText(txt, { x: 1.8, y: y + 0.45, w: 10.5, h: 0.6, fontSize: 16, color: C.accent5, isTextBox: true, margin: 0, valign: 'top' });
});
notes(s, 'WeighProof fixes this. After each weighing, the station writes a salted fingerprint of the ticket to Solana, signed by its own key. The raw data never leaves the factory. Anyone can scan the QR code to check it.',
  'WeighProof giải quyết việc này. Sau mỗi lần cân, trạm ghi dấu vân tay (có muối ngẫu nhiên) của phiếu lên Solana, ký bằng khoá riêng của trạm. Dữ liệu gốc không rời nhà máy. Ai cũng quét QR để kiểm tra.');

// 4 — Demo
pres.addSection({ title: 'Demo' });
s = pres.addSlide({ masterName: 'WP_CONTENT', sectionTitle: 'Demo' });
head(s, 'LIVE ON SOLANA DEVNET', 'Change one number and the ticket fails');
s.addImage({ path: path.join(IMG, 'app-ok.png'), x: 0.7, y: 2.45, w: 5.8, h: 3.26, altText: 'Verifier showing an authentic ticket', objectName: 'demo-authentic' });
s.addImage({ path: path.join(IMG, 'app-bad.png'), x: 6.83, y: 2.45, w: 5.8, h: 3.26, altText: 'Verifier showing a tampered ticket', objectName: 'demo-tampered' });
s.addText('Original ticket: AUTHENTIC', { x: 0.7, y: 5.85, w: 5.8, h: 0.4, fontSize: 16, bold: true, color: C.accent1, isTextBox: true, margin: 0 });
s.addText('Net weight +1,000 kg: TAMPERED', { x: 6.83, y: 5.85, w: 5.8, h: 0.4, fontSize: 16, bold: true, color: C.accent2, isTextBox: true, margin: 0 });
s.addText('Simulated tickets · one memo transaction per ticket · fee 0.000005 SOL', { x: 0.7, y: 6.3, w: 11.9, h: 0.35, fontSize: 12, color: C.accent5, isTextBox: true, margin: 0 });
notes(s, 'Here is a ticket recorded on devnet. The fingerprint matches, and the signature belongs to the station: authentic. Now someone adds one tonne to the net weight. The fingerprint no longer matches, so WeighProof flags it as tampered and shows which field changed.',
  'Đây là phiếu đã ghi lên devnet: dấu vân tay khớp, chữ ký đúng trạm cân → thật. Giờ có người cộng thêm 1 tấn vào khối lượng hàng: dấu vân tay không còn khớp, WeighProof báo bị sửa và chỉ ra ô nào bị sửa.');

// 5 — Quy mô
pres.addSection({ title: 'Scale' });
s = pres.addSlide({ masterName: 'WP_CONTENT', sectionTitle: 'Scale' });
head(s, 'SCALE', 'Hundreds of trucks a day, one transaction per batch');
card(s, 0.7, 2.6, 4.1, 3.6, 'scale-stat');
s.addText('5 → 1', { x: 1.05, y: 2.95, w: 3.4, h: 1.1, fontSize: 54, bold: true, color: C.text2, isTextBox: true, margin: 0 });
s.addText('Tested on devnet: 5 tickets, 1 transaction, every ticket verified on its own.', { x: 1.05, y: 4.15, w: 3.4, h: 1.6, fontSize: 16, color: C.accent5, isTextBox: true, margin: 0, valign: 'top' });
[['Merkle root on chain', 'The station groups tickets into a Merkle tree and writes only the root to Solana.'],
 ['Proof in every QR', 'Each ticket keeps its own short Merkle proof, so it can still be checked alone.'],
 ['Tamper still fails', 'Change any field, plate, weight or time, and the proof no longer reaches the root.']].forEach(([h, txt], i) => {
  const y = 2.6 + i * 1.25;
  s.addText(h, { x: 5.3, y, w: 7.3, h: 0.42, fontSize: 20, bold: true, color: C.text1, isTextBox: true, margin: 0 });
  s.addText(txt, { x: 5.3, y: y + 0.45, w: 7.3, h: 0.6, fontSize: 16, color: C.accent5, isTextBox: true, margin: 0, valign: 'top' });
});
notes(s, 'For busy stations, batch mode puts many tickets into one transaction with a Merkle tree, and every ticket can still be verified on its own.',
  'Trạm cân đông xe: chế độ lô gom nhiều phiếu vào 1 giao dịch bằng cây Merkle, từng phiếu vẫn tự kiểm tra được.');

// 6 — Kết
pres.addSection({ title: 'Close' });
s = pres.addSlide({ masterName: 'WP_DARK', sectionTitle: 'Close' });
s.addText('WHY ME · WHAT\'S NEXT', { x: 0.7, y: 0.75, w: 11.9, h: 0.4, fontSize: 14, bold: true, color: C.accent3, charSpacing: 2, isTextBox: true, margin: 0 });
s.addText('I build weighbridge and warehouse systems for a manufacturer in Vietnam', { x: 0.7, y: 1.2, w: 11.9, h: 1.3, fontSize: 34, bold: true, color: C.background1, isTextBox: true, margin: 0, valign: 'top' });
[['Built so far', 'Salted fingerprints, devnet anchoring, QR receipts, browser verifier, batch mode, station registry.'],
 ['Next 6 weeks', 'Hook into a live weighbridge app, mobile-first verifier, station key management, pilot with a real factory.'],
 ['Ask', 'Mentors on Solana program design and on selling trust tools to factories and logistics companies.']].forEach(([h, txt], i) => {
  const x = 0.7 + i * 4.07;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 3.0, w: 3.75, h: 3.0, rectRadius: 0.12, fill: { color: C.accent1 }, line: { color: C.accent1 }, objectName: `close-card-${i + 1}` });
  s.addText(h, { x: x + 0.35, y: 3.3, w: 3.1, h: 0.5, fontSize: 20, bold: true, color: C.background1, isTextBox: true, margin: 0 });
  s.addText(txt, { x: x + 0.35, y: 3.9, w: 3.1, h: 1.9, fontSize: 16, color: C.background1, isTextBox: true, margin: 0, valign: 'top' });
});
s.addText('github.com/ngothanhcanh/weighproof', { x: 0.7, y: 6.3, w: 8, h: 0.4, fontSize: 14, color: C.accent3, isTextBox: true, margin: 0 });
notes(s, 'I build weighbridge and warehouse systems for a manufacturer in Vietnam. Next, I will connect WeighProof to a live weighbridge and run a pilot. Thank you.',
  'Tôi làm hệ thống trạm cân và kho cho một nhà máy ở Việt Nam. Bước tiếp theo: nối WeighProof vào trạm cân thật và chạy thử. Cảm ơn.');

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('Xong:', OUT);
})();
