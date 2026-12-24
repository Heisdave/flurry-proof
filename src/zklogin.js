'use strict';
/**
 * zkLogin + sponsored claim path (design + wiring notes, no keys in repo).
 *
 * Contributors should not need a seed phrase or gas to claim a bounty.
 * The production path, per current Sui/Enoki docs (verified 22 Dec 2026):
 *
 * 1. Register Enoki wallets with dApp Kit so Google sign-in appears as a
 *    standard Sui wallet (zkLogin: OAuth -> deterministic Sui address,
 *    Enoki runs salt storage + proof generation).
 * 2. The contributor's claim/submit transaction is built in the browser;
 *    Enoki's sponsor address becomes gas owner via
 *    `enoki.prepareSponsoredTransaction` (public API key, browser-safe).
 * 3. The wallet signs; bytes + signature go to our backend, which calls
 *    `client.enoki.sponsorAndExecuteTransaction` with the PRIVATE API key
 *    (server-only, never shipped to the client, hard spending cap set in
 *    the Enoki portal) after checking the Move target is allowlisted
 *    (flurry_proof::bounty_escrow::submit_proof only).
 *
 * This MVP demo runs in paper mode with named demo identities so judges
 * can try the full flow with no account. Wiring Enoki needs a portal app
 * + Google OAuth client ID, which is a Dexter-owned setup step, listed in
 * SUBMISSION_DRAFT.md as a pre-submit decision, not faked here.
 */
const ENOKI_CONFIG = {
  network: 'testnet',
  // Public key is browser-safe; private key must only exist server-side.
  publicApiKeyEnv: 'ENOKI_PUBLIC_KEY',
  privateApiKeyEnv: 'ENOKI_PRIVATE_KEY',
  sponsoredMoveTargets: [
    // Filled with the published testnet package ID before submission.
    '<PACKAGE_ID>::bounty_escrow::submit_proof',
  ],
  authProviders: ['google'],
};

module.exports = { ENOKI_CONFIG };
