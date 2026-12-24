# Flurry Proof architecture

## Flow

```
Community                Contributor              AI checker service
    |                         |                         |
    | brief+rubric -> Walrus  |                         |
    | create_bounty (SUI -> shared Bounty object)       |
    |------------------------>|                         |
    |                         | Google sign-in (zkLogin)|
    |                         | evidence -> Walrus      |
    |                         | submit_proof (sponsored)|
    |                         |------------------------>|
    |                         |       score vs rubric   |
    |                         |       verdict -> Walrus |
    |                         |  submit_verdict (CheckerCap)
    |        pass: escrow -> contributor, same tx       |
    |        fail: bounty reopens, funds stay locked    |
    | refund after deadline if unpaid                   |
```

## Trust model, stated plainly

- The contract guarantees funds only move on a passing verdict or an expired refund. Nobody, including us, can drain a bounty.
- The checker is the trusted party for judgement quality. That trust is bounded and auditable: every verdict report, the evidence it scored and the rubric it scored against are permanent Walrus blobs referenced on-chain. A bad verdict is publicly provable, which is the pressure that keeps the checker honest. Roadmap: multi-checker quorum and creator appeal window before release.
- Walrus blobs are public. Evidence bundles must never contain secrets. Private evidence would need encryption (Seal) before upload; out of scope for this MVP.
- The `CheckerCap` holder cannot redirect funds. A pass can only pay the recorded claimant the locked amount.

## State machine (Move and paper mirror identical)

OPEN --submit_proof--> SUBMITTED --verdict pass--> PAID
SUBMITTED --verdict fail--> OPEN (attempts + 1)
OPEN --refund after deadline--> REFUNDED
SUBMITTED --refund after deadline + 48h grace--> REFUNDED

Guards: creator cannot claim own bounty; no submission after deadline;
no second submission while one is under review; score must be 0-100;
pass requires score >= 70 (required-criterion rule enforced by checker).

## Data on Walrus vs on-chain

On Walrus: brief + rubric JSON, evidence bundle, verdict report.
On-chain: blob IDs, reward balance, deadline, status, claimant, score, events.
