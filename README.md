# Flurry Proof

**Communities lock a bounty, contributors submit proof, AI checks it against the brief, and payment releases from escrow only on a verified pass.**

Built for CLAY Hackathon III (Lofi x Sui), AI product track. Testnet and paper mode only. No mainnet funds.

![Flurry Proof logo](assets/logo.png)

## The problem

Community bounties run on trust and screenshots. A contributor does the work and hopes the admin pays. An admin pays and hopes the work was real. Disputes are settled by whoever shouts loudest in the group chat, and there is no record anyone can check afterwards.

## How Flurry Proof fixes it

1. **Lock.** The community creates a bounty. The reward moves into a shared Move escrow object on Sui, where no one can pull it back early. The brief and its scoring rubric are stored on Walrus, referenced on-chain by blob ID.
2. **Prove.** A contributor signs in with Google (zkLogin via Enoki, no seed phrase, sponsored gas) and submits an evidence bundle. The bundle is stored on Walrus, so the proof cannot be quietly edited after the fact.
3. **Check.** The AI checker scores the evidence against the brief's rubric, criterion by criterion, and writes a verdict report to Walrus. The score and report blob ID are recorded on-chain.
4. **Release or reopen.** A pass at or above 70 with every required criterion met releases the escrow to the contributor in the same transaction. A fail reopens the bounty, moves no funds, and shows the contributor exactly what was missing. After the deadline, the creator can refund an unpaid bounty.

Every step emits an on-chain event, so the full history of a bounty, brief, proof, verdict and payout, is public and checkable forever.

## Why the Sui stack is the engine, not paint

- **Move objects:** the bounty is a shared object holding a `Balance<SUI>`. The only code paths that can move the reward are a passing verdict (to the claimant) and an expired refund (to the creator). That guarantee is enforced by the contract, not by our server.
- **Walrus:** briefs, evidence and verdict reports are content-addressed blobs. On-chain state stays small (blob IDs and scores), while the actual proof is permanent and tamper-evident.
- **zkLogin + Enoki sponsored transactions:** contributors claim with a Google account and no gas money, which is the difference between a bounty board for crypto natives and one a whole community can use.

## Run it (2 minutes, no keys, no capital)

```bash
node test/run_tests.js        # 9 tests: checker + escrow state machine
open demo/index.html          # interactive paper demo, full flow
node scripts/walrus_smoke.js  # live Walrus testnet: store + read back a verdict blob
```

Move contract:

```bash
cd move
sui move test                 # escrow release, fail-reopen, self-claim block, refund
```

## What is real and what is paper in this MVP

| Piece | State |
|---|---|
| Move escrow contract + tests | Real code, `move/sources/flurry_proof.move`, 4/4 Move tests pass |
| AI rubric checker | Real deterministic engine, `src/checker.js`. LLM judge slots into the same verdict shape |
| Walrus evidence storage | Real, verified live on testnet (see `docs/VERIFICATION.md`) |
| Paper escrow + demo | Faithful mirror of the Move transitions, labelled simulated |
| zkLogin / Enoki sponsorship | Wiring designed in `src/zklogin.js`; needs an Enoki portal app + Google OAuth client before it goes live |
| Testnet package publish | Published on Sui testnet. Package ID `0x01d7817e77713aaefe8565af3728f865cf5c96656ad3fb9d1ef7a10eca045604` ([Suiscan](https://suiscan.xyz/testnet/object/0x01d7817e77713aaefe8565af3728f865cf5c96656ad3fb9d1ef7a10eca045604), [publish tx](https://suiscan.xyz/testnet/tx/9hpS52uh93cQhZKKTRusdAjUsCV4RbRWemJAtw8TB1jB)) |

## Layout

- `move/` Move package: escrow contract and tests
- `src/checker.js` rubric scoring engine and verdict reports
- `src/escrow.js` paper escrow mirroring the Move state machine
- `src/walrus.js` Walrus testnet publisher/aggregator client
- `src/zklogin.js` Enoki zkLogin + sponsored claim design
- `demo/index.html` self-contained interactive demo
- `test/run_tests.js` zero-dependency test suite
- `docs/` architecture, demo script, verification log

## Roadmap beyond the hackathon

LLM judge with rubric-grounded reasoning, multi-winner bounties, contributor work-history records earned from settled bounties, and a community dashboard. The escrow is how the reputation is earned honestly, because it comes from real money that actually moved.


## Live links

- Demo: https://heisdave.github.io/flurry-proof/
- Demo video: https://github.com/Heisdave/flurry-proof/releases/download/demo-v1/Flurry_Proof_Demo.mp4
- Sui testnet package: https://suiscan.xyz/testnet/object/0x01d7817e77713aaefe8565af3728f865cf5c96656ad3fb9d1ef7a10eca045604
- Walrus testnet verdict blob: https://aggregator.walrus-testnet.walrus.space/v1/blobs/cuqhrSUUvxomBkOBR1EBO5xFsjnRoG9jBX-APueq26Y

## Contact and waitlist

Interested in a community pilot? Open a GitHub issue with your community size and bounty type, or contact @heisdave01. No personal details are needed to join the waitlist.
