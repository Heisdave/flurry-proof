'use strict';
/**
 * Flurry Proof AI checker (MVP).
 *
 * The brief carries a rubric: weighted criteria, each with the signals a
 * passing proof must show. The checker scores an evidence bundle against
 * that rubric and returns a verdict report with a per-criterion breakdown,
 * so a contributor sees exactly why they passed or failed.
 *
 * This MVP ships a deterministic rubric engine (no API key, no spend,
 * fully reproducible in tests). The scoring slot is pluggable: set
 * CHECKER_MODE=llm and provide a judge function to swap in an LLM judge
 * that returns the same verdict shape. The on-chain contract only cares
 * about the final score and the Walrus blob ID of this report.
 */
const crypto = require('node:crypto');

const PASS_THRESHOLD = 70;

function sha256(text) {
  return crypto.createHash('sha256').update(String(text)).digest('hex');
}

function normalise(text) {
  return String(text || '').toLowerCase();
}

/**
 * Score one criterion against the evidence text.
 * signals: substrings/keywords that evidence must contain.
 * Full marks when every signal is present, partial credit pro-rata.
 */
function scoreCriterion(criterion, evidenceText) {
  const haystack = normalise(evidenceText);
  const signals = criterion.signals || [];
  const found = signals.filter((s) => haystack.includes(normalise(s)));
  const missing = signals.filter((s) => !haystack.includes(normalise(s)));
  let ratio = signals.length === 0 ? 1 : found.length / signals.length;
  if (criterion.requiresLink) {
    const hasLink = /https?:\/\/\S+/.test(evidenceText);
    if (!hasLink) ratio = 0;
  }
  if (criterion.minChars && evidenceText.trim().length < criterion.minChars) {
    ratio = Math.min(ratio, 0.5);
  }
  return {
    id: criterion.id,
    label: criterion.label,
    weight: criterion.weight,
    required: Boolean(criterion.required),
    earned: Math.round(criterion.weight * ratio * 100) / 100,
    found,
    missing,
  };
}

/**
 * Check an evidence bundle against a brief.
 * brief:    { title, rubric: [{id,label,weight,required,signals,...}] }
 * evidence: { text, links?: string[], submittedBy }
 * Returns the verdict report that gets stored on Walrus and anchored
 * on-chain by blob ID.
 */
function checkProof(brief, evidence, opts = {}) {
  if (!brief || !Array.isArray(brief.rubric) || brief.rubric.length === 0) {
    throw new Error('brief.rubric must be a non-empty array');
  }
  const totalWeight = brief.rubric.reduce((sum, c) => sum + c.weight, 0);
  if (totalWeight !== 100) {
    throw new Error(`rubric weights must sum to 100, got ${totalWeight}`);
  }
  const evidenceText = [evidence.text || '', ...(evidence.links || [])].join('\n');
  const breakdown = brief.rubric.map((c) => scoreCriterion(c, evidenceText));
  const score = Math.round(breakdown.reduce((sum, b) => sum + b.earned, 0));
  const failedRequired = breakdown.filter(
    (b) => b.required && b.earned < b.weight,
  );
  const passed = score >= PASS_THRESHOLD && failedRequired.length === 0;
  return {
    checker: 'flurry-proof-rubric-v1',
    briefTitle: brief.title,
    submittedBy: evidence.submittedBy || null,
    evidenceHash: sha256(evidenceText),
    score,
    threshold: PASS_THRESHOLD,
    passed,
    failedRequired: failedRequired.map((b) => b.id),
    breakdown,
    checkedAt: opts.now || new Date().toISOString(),
    summary: passed
      ? `Pass: ${score}/100. Every required criterion met. Escrow can release.`
      : `Fail: ${score}/100.` +
        (failedRequired.length
          ? ` Required criteria incomplete: ${failedRequired.map((b) => b.label).join(', ')}.`
          : ` Below the ${PASS_THRESHOLD} threshold.`) +
        ' Bounty reopens, no funds move.',
  };
}

module.exports = { checkProof, sha256, PASS_THRESHOLD };
