// Kết nối Solana (mặc định devnet) + khoá của trạm cân.
const fs = require('fs');
const path = require('path');
const { Connection, Keypair, LAMPORTS_PER_SOL, Transaction, sendAndConfirmTransaction } = require('@solana/web3.js');
const { createMemoInstruction } = require('@solana/spl-memo');

const RPC = process.env.WP_RPC || 'https://api.devnet.solana.com';
const KEY_FILE = path.join(__dirname, '..', '.keys', 'station.json');

const connection = () => new Connection(RPC, 'confirmed');

const loadStation = () => {
  if (!fs.existsSync(KEY_FILE)) throw new Error('Chưa có khoá trạm cân — chạy: node cli.js init');
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(KEY_FILE, 'utf8'))));
};

const createStation = () => {
  if (fs.existsSync(KEY_FILE)) return loadStation();
  fs.mkdirSync(path.dirname(KEY_FILE), { recursive: true, mode: 0o700 });
  const kp = Keypair.generate();
  fs.writeFileSync(KEY_FILE, JSON.stringify([...kp.secretKey]), { mode: 0o600 });
  return kp;
};

const balance = async pk => (await connection().getBalance(pk)) / LAMPORTS_PER_SOL;

const airdrop = async (pk, sol = 1) => {
  const c = connection();
  const sig = await c.requestAirdrop(pk, sol * LAMPORTS_PER_SOL);
  await c.confirmTransaction(sig, 'confirmed');
  return sig;
};

// Ghi 1 memo, trạm cân ký → chữ ký giao dịch là "biên nhận".
const writeMemo = async (station, text) => {
  const tx = new Transaction().add(createMemoInstruction(text, [station.publicKey]));
  return sendAndConfirmTransaction(connection(), tx, [station], { commitment: 'confirmed' });
};

// Đọc lại memo + người ký + thời điểm khối của 1 giao dịch.
const readMemo = async sig => {
  const tx = await connection().getParsedTransaction(sig, { commitment: 'confirmed', maxSupportedTransactionVersion: 0 });
  if (!tx) return null;
  const ix = tx.transaction.message.instructions.find(i => i.program === 'spl-memo');
  const signers = tx.transaction.message.accountKeys.filter(k => k.signer).map(k => k.pubkey.toBase58());
  return { memo: ix && ix.parsed, signers, blockTime: tx.blockTime, slot: tx.slot };
};

const explorer = sig => `https://explorer.solana.com/tx/${sig}${RPC.includes('devnet') ? '?cluster=devnet' : ''}`;

module.exports = { RPC, connection, loadStation, createStation, balance, airdrop, writeMemo, readMemo, explorer };
