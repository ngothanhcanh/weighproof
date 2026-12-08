#!/usr/bin/env node
/* Dựng video WeighProof (motion graphics, 1920x1080, 30 fps, không giật).
 *   node pitch/film/build.cjs              → pitch/WeighProof-demo.mp4 (+ .vi.srt, .en.srt)
 *   STILLS="3,25,60" node build.cjs        → chỉ chụp các mốc giây ra build/still_*.png để soát
 * Giọng: VieNeu v3 Turbo "Adam" (tts.py của excel-shorts), mỗi nhịp một file, có cache theo nội dung.
 * Hình: film.html, window.render(t) tất định → Chrome headless chụp từng khung → ffmpeg. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { spawn, spawnSync, execFileSync } = require('child_process');
const { chromium } = require('/Users/ngothanhcanh/Developer/script/dt-colwidth/node_modules/playwright-core');

const FFMPEG = '/Users/ngothanhcanh/Developer/script/video-tram-can/node_modules/ffmpeg-static/ffmpeg';
const VIENEU_PY = '/Users/ngothanhcanh/Developer/script/video-tram-can/.venv-vieneu/bin/python';
const TTS_PY = '/Users/ngothanhcanh/Developer/script/excel-shorts/tts.py';
const FPS = 30, LEAD = 0.6, GAP = 0.35, TAIL = 0.7, TEMPO = +(process.env.TEMPO || 1.1);
const DIR = __dirname, WORK = path.join(DIR, 'build'), CACHE = path.join(WORK, 'tts');
const OUT = path.join(DIR, '..', 'WeighProof-demo.mp4');
fs.mkdirSync(CACHE, { recursive: true });

const S = JSON.parse(fs.readFileSync(path.join(DIR, 'script.json'), 'utf8')).scenes;
// Cách đọc: tên riêng tiếng Anh viết theo âm Việt để giọng Adam đọc trôi
const speak = b => (b.say || b.vi).replace(/WeighProof/g, 'Uây prúp').replace(/Solana/g, 'Sô la na').replace(/\bQR\b/g, 'Q R').replace(/USD/g, 'đô la');
const dur = f => { const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(spawnSync(FFMPEG, ['-hide_banner', '-i', f], { encoding: 'utf8' }).stderr); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 0; };

// 1) Giọng đọc từng nhịp (cache theo nội dung + giọng)
const beats = S.flatMap(s => s.beats);
beats.forEach(b => { b.raw = path.join(CACHE, crypto.createHash('sha1').update('Adam|' + speak(b)).digest('hex').slice(0, 16) + '.wav'); });
const todo = beats.filter(b => !fs.existsSync(b.raw));
if (todo.length) {
  console.log(`Đọc ${todo.length} câu bằng giọng Adam…`);
  const jobs = path.join(WORK, 'tts-jobs.json');
  fs.writeFileSync(jobs, JSON.stringify(todo.map(b => ({ text: speak(b), out: b.raw }))));
  execFileSync(VIENEU_PY, [TTS_PY, jobs], { env: { ...process.env, VOICE: 'Adam' }, stdio: ['ignore', 'ignore', 'inherit'] });
}
// Tăng tốc nhẹ (giữ cao độ), cắt lặng đầu/cuối, chuẩn âm lượng
beats.forEach((b, i) => {
  b.wav = path.join(WORK, `b${i}.wav`);
  execFileSync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-i', b.raw, '-af',
    `silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,atempo=${TEMPO},highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=7`,
    '-ar', '48000', '-ac', '2', b.wav]);
  b.d = dur(b.wav);
});

// 2) Dòng thời gian: cảnh = LEAD + các nhịp (cách GAP) + TAIL, không ngắn hơn min
let t = 0;
const TL = S.map(s => {
  let lt = LEAD;
  const bs = s.beats.map(b => { const x = { start: lt, end: lt + b.d, vi: b.vi, en: b.en }; lt += b.d + GAP; b.at = t + x.start; return x; });
  const length = Math.max(lt - GAP + TAIL, s.min || 0);
  const sc = { id: s.id, cont: !!s.cont, chapter: s.chapter, chapterEn: s.chapterEn || '', start: t, end: t + length, beats: bs };
  t += length; return sc;
});
const TOTAL = t;
console.log(`${TL.length} cảnh, ${TOTAL.toFixed(1)} giây:`, TL.map(s => `${s.id}@${s.start.toFixed(1)}`).join(' '));

// Âm thanh: đặt từng nhịp đúng mốc
const audio = path.join(WORK, 'voice.wav');
execFileSync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', ...beats.flatMap(b => ['-i', b.wav]), '-filter_complex',
  beats.map((b, i) => `[${i}:a]adelay=${Math.round(b.at * 1000)}:all=1[a${i}]`).join(';') + ';' + beats.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${beats.length}:normalize=0,apad,atrim=0:${TOTAL.toFixed(3)}[o]`,
  '-map', '[o]', '-ar', '48000', audio]);

// Phụ đề rời
const tc = s => { const ms = Math.round(s * 1000); return [Math.floor(ms / 3600000), Math.floor(ms / 60000) % 60, Math.floor(ms / 1000) % 60].map(x => String(x).padStart(2, '0')).join(':') + ',' + String(ms % 1000).padStart(3, '0'); };
for (const lang of ['vi', 'en']) {
  let n = 0; const rows = [];
  TL.forEach(s => s.beats.forEach(b => rows.push(`${++n}\n${tc(s.start + b.start)} --> ${tc(s.start + b.end + 0.2)}\n${b[lang]}\n`)));
  fs.writeFileSync(OUT.replace(/\.mp4$/, `.${lang}.srt`), rows.join('\n'));
}

if (process.env.TTS_ONLY) process.exit(0); // chỉ làm giọng + dòng thời gian

// 3) Khung hình
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.join(DIR, 'film.html'));
  await page.evaluate(([tl, total]) => window.setup(tl, total), [TL, TOTAL]);
  await page.evaluate(() => document.fonts.ready);
  if (process.env.STILLS) {
    for (const x of process.env.STILLS.split(',').map(Number)) {
      await page.evaluate(v => window.render(v), x);
      await page.screenshot({ path: path.join(WORK, `still_${x}.png`) });
    }
    await browser.close(); console.log('Ảnh soát ở', WORK); return;
  }
  const ff = spawn(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', audio,
    '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-pix_fmt', 'yuv420p', '-profile:v', 'main', '-level:v', '4.0',
    '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
  const frames = Math.ceil(TOTAL * FPS);
  for (let f = 0; f < frames; f++) {
    await page.evaluate(x => window.render(x), f / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 300 === 0) console.log(`  khung ${f}/${frames}`);
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', c => (c ? rej(new Error('ffmpeg ' + c)) : res())));
  await browser.close();
  console.log(`Xong: ${OUT} (${(fs.statSync(OUT).size / 1048576).toFixed(1)} MB, ${TOTAL.toFixed(1)} giây)`);
})().catch(e => { console.error(e); process.exit(1); });
