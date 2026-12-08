// Dựng video demo tiếng Anh từ pitch/img/*.png + giọng macOS (Samantha) + phụ đề đốt sẵn.
// node pitch/video.cjs → pitch/WeighProof-demo.mp4 (+ .srt)
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');
const FF = '/Users/ngothanhcanh/Developer/script/video-tram-can/node_modules/ffmpeg-static/ffmpeg';
const IMG = path.join(__dirname, 'img'), WORK = path.join(__dirname, 'build');
const VOICE = process.env.VOICE || 'Samantha', RATE = process.env.RATE || '172';
const PAD = 0.7, FPS = 30;

const SCENES = [
  ['s1.png', 'This is WeighProof: weighbridge tickets that drivers, suppliers and auditors can check with a phone, without having to trust the factory.'],
  ['s2.png', 'In a factory, the weighing ticket decides how much a supplier is paid. But it lives in the factory\'s own database, and anyone with access can change a number after the truck has gone. Rigged scales are a known problem, and altering data is one way to cheat.'],
  ['sv.png', 'How big is this? Vietnam imported five point four five million tonnes of wheat in 2025, worth one point four six billion dollars. A gap of just zero point one percent is about one and a half million dollars a year, on wheat alone. WeighProof costs a station about four hundredths of a SOL a year.',
    'How big is this? Vietnam imported 5.45 million tonnes of wheat in 2025, worth $1.46 billion. A gap of just 0.1% is about $1.5 million a year, on wheat alone. WeighProof costs a station about 0.04 SOL a year.'],
  ['s3.png', 'WeighProof fixes this. After each weighing, the station writes a salted fingerprint of the ticket to Solana, signed by its own key. The raw data never leaves the factory.'],
  ['s4.png', 'The printed ticket carries a QR code. Scan it, and the browser checks the ticket against Solana. No wallet, no login.'],
  ['app-ok.png', 'Here is a ticket recorded on devnet. The fingerprint matches, and the signature belongs to the station. Authentic.'],
  ['app-bad.png', 'Now someone adds one tonne to the net weight. The fingerprint no longer matches, so WeighProof flags the ticket as tampered.'],
  ['app-bad-field.png', 'It also shows exactly which field was changed.'],
  ['explorer.png', 'Anyone can inspect the record on the Solana explorer. It cost five thousand lamports, a fraction of a cent.'],
  ['s5.png', 'For busy stations, batch mode puts many tickets into one transaction with a Merkle tree, and every ticket can still be verified on its own.'],
  ['s6.png', 'I build weighbridge and warehouse systems for a manufacturer in Vietnam. Next, I will connect WeighProof to a live weighbridge, run a pilot, and then bring it to third-party warehouses. Thank you.'],
];

// Phụ đề tiếng Việt (dòng vàng dưới dòng tiếng Anh), cùng thứ tự với SCENES
const VI = [
  'Đây là WeighProof: phiếu cân mà tài xế, nhà cung cấp và kiểm toán tự kiểm tra bằng điện thoại, không cần tin nhà máy.',
  'Ở nhà máy, phiếu cân quyết định trả nhà cung cấp bao nhiêu tiền. Nhưng phiếu nằm trong cơ sở dữ liệu của nhà máy, ai có quyền đều sửa được số sau khi xe đã đi. Cân gian là chuyện có thật, và sửa dữ liệu là một cách gian lận.',
  'Lớn cỡ nào? Năm 2025 Việt Nam nhập 5,45 triệu tấn lúa mì, trị giá 1,46 tỷ USD. Chỉ lệch 0,1% đã là khoảng 1,5 triệu USD mỗi năm, riêng lúa mì. WeighProof tốn mỗi trạm khoảng 0,04 SOL một năm.',
  'WeighProof giải quyết việc này. Sau mỗi lần cân, trạm ghi dấu vân tay (có muối ngẫu nhiên) của phiếu lên Solana, ký bằng khoá riêng của trạm. Dữ liệu gốc không rời nhà máy.',
  'Phiếu in có mã QR. Quét mã, trình duyệt đối chiếu phiếu với Solana. Không cần ví, không cần đăng nhập.',
  'Đây là phiếu đã ghi trên devnet. Dấu vân tay khớp, chữ ký đúng của trạm cân. Phiếu thật.',
  'Giờ có người cộng thêm 1 tấn vào khối lượng hàng. Dấu vân tay không còn khớp, nên WeighProof báo phiếu đã bị sửa.',
  'Trang còn chỉ ra đúng ô bị sửa.',
  'Ai cũng xem được bản ghi trên Solana Explorer. Phí 5.000 lamport, chưa tới một xu.',
  'Trạm đông xe thì chế độ lô gom nhiều phiếu vào một giao dịch bằng cây Merkle, từng phiếu vẫn tự kiểm tra được.',
  'Tôi làm hệ thống trạm cân và kho cho một nhà máy ở Việt Nam. Tiếp theo: nối WeighProof vào trạm cân thật, chạy thử, rồi mở rộng sang kho thuê. Cảm ơn.',
];
if (VI.length !== SCENES.length) throw new Error('VI phải khớp số cảnh');

const dur = f => { const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(spawnSync(FF, ['-hide_banner', '-i', f], { encoding: 'utf8' }).stderr); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 0; };
const ts = s => { const ms = Math.round(s * 1000); const h = String(Math.floor(ms / 3600000)).padStart(2, '0'), m = String(Math.floor(ms / 60000) % 60).padStart(2, '0'), x = String(Math.floor(ms / 1000) % 60).padStart(2, '0'); return `${h}:${m}:${x},${String(ms % 1000).padStart(3, '0')}`; };

// Tách câu dài thành dòng phụ đề ≤ 70 ký tự (chỉ cắt ở dấu câu có khoảng trắng sau, để giữ 5.45 / 0.1%), thời gian theo tỉ lệ ký tự.
const cues = (text, start, d) => {
  const parts = text.split(/(?<=[.,:])\s+/).map(s => s.trim()).filter(Boolean), lines = [];
  for (const p of parts) { const l = lines[lines.length - 1]; if (l && (l + ' ' + p).length <= 70) lines[lines.length - 1] = l + ' ' + p; else lines.push(p); }
  const total = lines.reduce((a, l) => a + l.length, 0); let t = start;
  return lines.map(l => { const e = t + d * l.length / total; const c = { s: t, e, l }; t = e; return c; });
};

fs.rmSync(WORK, { recursive: true, force: true }); fs.mkdirSync(WORK, { recursive: true });
let t = 0; const srt = [], srtVi = [], clips = [];
SCENES.forEach(([img, text, sub], i) => {
  const aiff = path.join(WORK, `a${i}.aiff`);
  execFileSync('say', ['-v', VOICE, '-r', RATE, '-o', aiff, text]);
  const ad = dur(aiff), d = ad + PAD * 2;
  srt.push(...cues(sub || text, t + PAD, ad)); // sub: phụ đề viết số khi lời đọc phải đọc thành chữ
  srtVi.push(...cues(VI[i], t + PAD, ad));
  const frames = Math.round(d * FPS), clip = path.join(WORK, `c${i}.mp4`);
  // phóng nhẹ 1.00 → 1.05 suốt cảnh; giọng chèn sau PAD giây
  execFileSync(FF, ['-y', '-hide_banner', '-loglevel', 'error', '-loop', '1', '-i', path.join(IMG, img), '-i', aiff,
    '-filter_complex', `[0:v]scale=3840:-2,zoompan=z='1+0.05*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1920x1080:fps=${FPS},format=yuv420p[v];[1:a]adelay=${PAD * 1000}:all=1,apad,atrim=0:${d.toFixed(3)},aresample=44100[a]`,
    '-map', '[v]', '-map', '[a]', '-t', d.toFixed(3), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '128k', clip]);
  clips.push(clip); t += d;
  console.log(`cảnh ${i + 1}/${SCENES.length} ${d.toFixed(1)}s`);
});
srt.push({ s: t - 2.2, e: t, l: 'Narration: synthesized voice. Demo uses simulated tickets on Solana devnet.' });
srtVi.push({ s: t - 2.2, e: t, l: 'Giọng đọc tổng hợp. Demo dùng phiếu giả lập trên Solana devnet.' });
const srtViFile = path.join(__dirname, 'WeighProof-demo.vi.srt');
const toSrt = list => list.map((c, i) => `${i + 1}\n${ts(c.s)} --> ${ts(c.e)}\n${c.l}\n`).join('\n');
fs.writeFileSync(srtViFile, toSrt(srtVi));
const srtFile = path.join(__dirname, 'WeighProof-demo.srt');
fs.writeFileSync(srtFile, toSrt(srt));
fs.writeFileSync(path.join(WORK, 'list.txt'), clips.map(c => `file '${c}'`).join('\n'));
const joined = path.join(WORK, 'joined.mp4');
execFileSync(FF, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(WORK, 'list.txt'), '-c', 'copy', joined]);
const out = path.join(__dirname, 'WeighProof-demo.mp4');
// Anh trắng ở trên, Việt vàng ở dưới; Arial (Supplemental) có đủ dấu tiếng Việt
const base = 'FontName=Arial,FontSize=14,BackColour=&H1A000000,BorderStyle=4,Outline=0,Shadow=0';
const style = `${base},PrimaryColour=&H00FFFFFF,MarginV=52`, styleVi = `${base},PrimaryColour=&H0000E6FF,MarginV=18`;
const FONTS = '/System/Library/Fonts/Supplemental';
execFileSync(FF, ['-y', '-hide_banner', '-loglevel', 'error', '-i', joined, '-vf', `subtitles=${srtFile}:fontsdir=${FONTS}:force_style='${style}',subtitles=${srtViFile}:fontsdir=${FONTS}:force_style='${styleVi}'`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-c:a', 'copy', '-movflags', '+faststart', out]);
console.log(`Xong: ${out} (${t.toFixed(1)} giây, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
