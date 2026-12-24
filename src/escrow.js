'use strict';
/**
 * Paper escrow: a faithful off-chain mirror of move/sources/flurry_proof.move
 * so the full flow runs in the demo and tests with zero capital.
 * Every transition and guard here matches the Move contract one-for-one.
 */
const { checkProof, PASS_THRESHOLD } = require('./checker');

const STATUS = { OPEN: 'OPEN', SUBMITTED: 'SUBMITTED', PAID: 'PAID', REFUNDED: 'REFUNDED' };
const VERDICT_GRACE_MS = 172_800_000; // 48h, same as Move

class BountyEscrow {
  constructor({ creator, title, brief, briefBlobId, rewardMist, deadlineMs, now }) {
    if (!(rewardMist > 0)) throw new Error('EZeroReward');
    if (!(deadlineMs > now)) throw new Error('EDeadlinePast');
    this.creator = creator;
    this.title = title;
    this.brief = brief;
    this.briefBlobId = briefBlobId || null;
    this.rewardMist = rewardMist;
    this.lockedMist = rewardMist;
    this.deadlineMs = deadlineMs;
    this.status = STATUS.OPEN;
    this.claimant = null;
    this.evidenceBlobId = null;
    this.verdict = null;
    this.attempts = 0;
    this.ledger = [{ type: 'BountyCreated', creator, amount: rewardMist, at: now }];
  }

  submitProof({ claimant, evidence, evidenceBlobId, now }) {
    if (this.status !== STATUS.OPEN) throw new Error('EBountyNotOpen');
    if (now > this.deadlineMs) throw new Error('EBountyClosed');
    if (claimant === this.creator) throw new Error('ECreatorCannotClaim');
    this.claimant = claimant;
    this.evidence = evidence;
    this.evidenceBlobId = evidenceBlobId || null;
    this.status = STATUS.SUBMITTED;
    this.attempts += 1;
    this.ledger.push({ type: 'ProofSubmitted', claimant, attempt: this.attempts, at: now });
    return this;
  }

  /** Run the AI checker and settle exactly like Move submit_verdict. */
  runVerdict({ now }) {
    if (this.status !== STATUS.SUBMITTED) throw new Error('ENotSubmitted');
    const verdict = checkProof(this.brief, { ...this.evidence, submittedBy: this.claimant });
    this.verdict = verdict;
    this.ledger.push({
      type: 'VerdictRecorded', claimant: this.claimant,
      score: verdict.score, passed: verdict.passed, at: now,
    });
    if (verdict.passed && verdict.score >= PASS_THRESHOLD) {
      const amount = this.lockedMist;
      this.lockedMist = 0;
      this.status = STATUS.PAID;
      this.ledger.push({ type: 'BountyPaid', claimant: this.claimant, amount, at: now });
    } else {
      this.status = STATUS.OPEN;
      this.claimant = null;
      this.evidence = null;
      this.evidenceBlobId = null;
    }
    return verdict;
  }

  refund({ caller, now }) {
    if (caller !== this.creator) throw new Error('ENotCreator');
    if (this.status !== STATUS.OPEN && this.status !== STATUS.SUBMITTED) {
      throw new Error('EBountyClosed');
    }
    const expiry = this.status === STATUS.SUBMITTED
      ? this.deadlineMs + VERDICT_GRACE_MS
      : this.deadlineMs;
    if (now <= expiry) throw new Error('ENotExpired');
    const amount = this.lockedMist;
    this.lockedMist = 0;
    this.status = STATUS.REFUNDED;
    this.ledger.push({ type: 'BountyRefunded', creator: this.creator, amount, at: now });
    return amount;
  }
}

module.exports = { BountyEscrow, STATUS, VERDICT_GRACE_MS };
