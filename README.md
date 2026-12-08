# WeighProof

Tamper-proof weighbridge tickets on Solana. Built for Superteam Vietnam — Build Station: Winter Challenge (Dec 2026 – Jan 2027).

## Problem
In factories, the truck weighing ticket decides how much a supplier is paid and how much goods leave the gate. Tickets live in a local database that staff can edit, so weight disputes are common and hard to settle.

## Why it matters
- Vietnam imported **5.45 million tonnes of wheat in 2025 (US$1.46 billion)** — every tonne crosses a weighbridge ([Vietnam Customs via Báo Lâm Đồng](https://baolamdong.vn/viet-nam-nhap-khau-hon-545-trieu-tan-lua-mi-nam-2025-chi-gan-146-ty-usd-428519.html)).
- A gap of just **0.1%** on that wheat is about **US$1.5 million a year** (illustrative, conservative assumption — there is no public figure for weighbridge losses in Vietnam).
- Rigged scales are a known problem ([VnExpress](https://vnexpress.net/diem-mat-lo-do-can-gian-o-tp-hcm-2732463.html)); Mettler Toledo lists altering data among the ways to cheat at a truck scale ([guide](https://www.mt.com/au/en/home/library/stories/transport-logistics/combat-fraud-at-the-truck-scale.html)).
- WeighProof costs a station about **0.04 SOL a year** with one batch transaction an hour.
- Same engine fits sugarcane, cassava, coffee, rice, scrap steel — and next, third-party warehouses.

## How it works
1. When a truck finishes weighing, the station builds a canonical record (ticket no., station, plate, product, gross/tare/net, times) plus a random 16-byte salt.
2. It writes `WP1|<ticketNo>|<sha256>` to Solana with the Memo program, signed by the station's key. Only the fingerprint goes on chain — never the raw data. The salt stops anyone from guessing ticket contents from the public hash.
3. The printed ticket carries a QR code. Anyone (driver, buyer, auditor) scans it → `verify.html` recomputes the fingerprint in the browser and compares it with the transaction on Solana: ✓ AUTHENTIC or ✗ TAMPERED (with the changed field).

Cost: one memo transaction per ticket (5,000 lamports base fee, a fraction of a cent).

## Run (devnet)
```
npm install
node cli.js init                              # station key in .keys/ (devnet), shows balance
node cli.js anchor samples/DEMO-0001.json     # → receipts/DEMO-0001.{json,png,url.txt}
node cli.js verify receipts/DEMO-0001.json    # ✓ / ✗
node cli.js batch samples/DEMO-000{4..8}.json # 5 tickets, 1 transaction (Merkle root)
WP_VERIFY_URL=https://ngothanhcanh.github.io/weighproof/verify.html node cli.js qr receipts/*.json
node scripts/demo-site.cjs                    # rebuild docs/index.html (GitHub Pages)
```

**Demo video:** `node pitch/film/build.cjs` renders `pitch/WeighProof-demo.mp4` (motion graphics drawn in `pitch/film/film.html`, frame-by-frame; Vietnamese narration with a synthesized voice, VI + EN subtitles). Download it from the [release](https://github.com/ngothanhcanh/weighproof/releases/tag/v0.1.0).

**Live demo:** https://ngothanhcanh.github.io/weighproof/ — scan or open a ticket, then edit a field to see it fail.
All sample tickets are simulated (no real company data).

Built with help from an AI coding assistant (Claude); demo narration is a synthesized voice.

## Status
- [x] Fingerprint + salt, validation (net = gross − tare)
- [x] Anchor to Solana devnet via Memo, signed by station key
- [x] Receipt + QR code
- [x] Browser verifier (no wallet, no backend) with tamper demo
- [x] Host verifier publicly (GitHub Pages) so QR works on phones
- [x] Batch mode: Merkle root of many tickets per transaction (`WPB1|<count>|<root>`, proof in the QR)
- [x] Station registry (`docs/stations.json`: which public key belongs to which station)
- [ ] Hook into a real weighbridge app (export after second weighing)
