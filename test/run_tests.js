'use strict';
/** Zero-dependency test suite: node test/run_tests.js */
const assert = require('node:assert');
const { checkProof } = require('../src/checker');
const { BountyEscrow } = require('../src/escrow');

let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log(`ok - ${name}`); }
  catch (err) { console.error(`FAIL - ${name}\n  ${err.message}`); process.exitCode = 1; }
}

const BRIEF = {
  title: 'Lofi explainer thread bounty',
  rubric: [
    { id: 'link', label: 'Public post link', weight: 30, required: true, requiresLink: true, signals: ['x.com'] },
    { id: 'topics', label: 'Covers CLAY, Sui and Walrus', weight: 40, required: true, signals: ['clay', 'sui', 'walrus'] },
    { id: 'depth', label: 'Substantive write-up', weight: 30, required: false, minChars: 200, signals: ['escrow', 'proof'] },
  ],
};
const GOOD = {
  text: 'My CLAY thread explains how Flurry Proof locks a bounty in escrow on Sui, ' +
    'stores the proof on Walrus, and releases payment only after the AI check passes. ' +
    'Full breakdown of the brief, the rubric and the verdict inside the thread.',
  links: ['https://x.com/example/status/123'],
};
const WEAK = { text: 'done, trust me', links: [] };
const NOW = 1_800_000_000_000;

function freshBounty() {
  return new BountyEscrow({
    creator: 'lofi-community', title: BRIEF.title, brief: BRIEF,
    briefBlobId: 'walrus-brief', rewardMist: 1_000_000_000,
    deadlineMs: NOW + 86_400_000, now: NOW,
  });
}

test('checker passes complete proof at or above threshold', () => {
  const v = checkProof(BRIEF, GOOD);
  assert.strictEqual(v.passed, true);
  assert.ok(v.score >= 70, `score ${v.score}`);
});

test('checker fails weak proof and names missing required criteria', () => {
  const v = checkProof(BRIEF, WEAK);
  assert.strictEqual(v.passed, false);
  assert.ok(v.failedRequired.includes('link'));
  assert.ok(v.failedRequired.includes('topics'));
});

test('rubric weights must sum to 100', () => {
  assert.throws(() => checkProof({ title: 'x', rubric: [{ id: 'a', label: 'a', weight: 10, signals: [] }] }, GOOD));
});

test('pass verdict releases full escrow to claimant exactly once', () => {
  const b = freshBounty();
  b.submitProof({ claimant: 'contributor', evidence: GOOD, evidenceBlobId: 'walrus-ev', now: NOW + 1 });
  const v = b.runVerdict({ now: NOW + 2 });
  assert.strictEqual(v.passed, true);
  assert.strictEqual(b.status, 'PAID');
  assert.strictEqual(b.lockedMist, 0);
  const paid = b.ledger.filter((e) => e.type === 'BountyPaid');
  assert.strictEqual(paid.length, 1);
  assert.strictEqual(paid[0].amount, 1_000_000_000);
  assert.throws(() => b.runVerdict({ now: NOW + 3 }), /ENotSubmitted/);
});

test('fail verdict reopens bounty, funds stay locked, retry can pass', () => {
  const b = freshBounty();
  b.submitProof({ claimant: 'contributor', evidence: WEAK, now: NOW + 1 });
  const v1 = b.runVerdict({ now: NOW + 2 });
  assert.strictEqual(v1.passed, false);
  assert.strictEqual(b.status, 'OPEN');
  assert.strictEqual(b.lockedMist, 1_000_000_000);
  b.submitProof({ claimant: 'contributor', evidence: GOOD, now: NOW + 3 });
  assert.strictEqual(b.attempts, 2);
  assert.strictEqual(b.runVerdict({ now: NOW + 4 }).passed, true);
  assert.strictEqual(b.status, 'PAID');
});

test('creator cannot claim own bounty', () => {
  const b = freshBounty();
  assert.throws(
    () => b.submitProof({ claimant: 'lofi-community', evidence: GOOD, now: NOW + 1 }),
    /ECreatorCannotClaim/,
  );
});

test('no submission after deadline, no double submission', () => {
  const b = freshBounty();
  assert.throws(
    () => b.submitProof({ claimant: 'c', evidence: GOOD, now: NOW + 90_000_000 }),
    /EBountyClosed/,
  );
  b.submitProof({ claimant: 'c', evidence: GOOD, now: NOW + 1 });
  assert.throws(
    () => b.submitProof({ claimant: 'd', evidence: GOOD, now: NOW + 2 }),
    /EBountyNotOpen/,
  );
});

test('expired open bounty refunds creator only', () => {
  const b = freshBounty();
  assert.throws(() => b.refund({ caller: 'lofi-community', now: NOW + 1 }), /ENotExpired/);
  assert.throws(() => b.refund({ caller: 'someone-else', now: NOW + 90_000_000 }), /ENotCreator/);
  const amount = b.refund({ caller: 'lofi-community', now: NOW + 90_000_000 });
  assert.strictEqual(amount, 1_000_000_000);
  assert.strictEqual(b.status, 'REFUNDED');
});

test('submitted proof gets 48h verdict grace before refund', () => {
  const b = freshBounty();
  b.submitProof({ claimant: 'c', evidence: GOOD, now: NOW + 1 });
  assert.throws(
    () => b.refund({ caller: 'lofi-community', now: NOW + 90_000_000 }),
    /ENotExpired/,
  );
});

console.log(`\n${passed} tests passed${process.exitCode ? ' (with failures above)' : ''}`);
