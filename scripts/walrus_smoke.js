'use strict';
/**
 * Live Walrus testnet smoke test: stores a sample verdict report as a blob
 * through the public testnet publisher and reads it back via the aggregator.
 * No wallet, no spend (testnet publisher pays testnet WAL/SUI).
 * Run: node scripts/walrus_smoke.js
 */
const { storeBlob, readBlob } = require('../src/walrus');
const { checkProof } = require('../src/checker');

(async () => {
  const verdict = checkProof(
    {
      title: 'Flurry Proof walrus smoke brief',
      rubric: [
        { id: 'topics', label: 'Covers Sui and Walrus', weight: 100, required: true, signals: ['sui', 'walrus'] },
      ],
    },
    { text: 'Evidence stored on Walrus, escrow settled on Sui.', submittedBy: 'flurry-proof-smoke' },
  );
  const stored = await storeBlob({ kind: 'flurry-proof-verdict', verdict }, { epochs: 5 });
  console.log('blobId:', stored.blobId);
  console.log('readUrl:', stored.readUrl);
  const back = await readBlob(stored.blobId);
  const parsed = JSON.parse(back);
  console.log('read-back score:', parsed.verdict.score, 'passed:', parsed.verdict.passed);
  if (parsed.verdict.evidenceHash !== verdict.evidenceHash) {
    throw new Error('read-back hash mismatch');
  }
  console.log('WALRUS SMOKE OK');
})().catch((err) => { console.error(err); process.exit(1); });
