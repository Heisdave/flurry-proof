# CLAY Hackathon III submission preview: Flurry Proof

Status: PUBLIC PACKAGE READY. Form NOT submitted. Final preview needs Dexter yes on exact fields below.
Deadline check 24 Dec 2026: This Week in Sui lists submissions closing 31 Dec 2026, date only, no closing hour or timezone found. Official site lists no deadline. Target submit by 30 Dec 2026 WAT.

## Exact form fields for preview

- Team / Project Lead Name: Dexter
- Email Address: [DEXTER CONFIRM: use obirikwudavidstephen01@gmail.com?]
- Primary Contact Handle: Telegram @heisdave010 [backup Discord Heisdave; X @heisdave01 if form expects X]
- Project Title: Flurry Proof
- Track / lane: AI product
- Description: paste text below
- Project Logo: assets/logo.png, 1:1 PNG, 1024x1024
- Public GitHub Repository: https://github.com/Heisdave/flurry-proof
- Demo Video: https://github.com/Heisdave/flurry-proof/releases/download/demo-v1/Flurry_Proof_Demo.mp4
- Website: https://heisdave.github.io/flurry-proof/
- Package ID: 0x01d7817e77713aaefe8565af3728f865cf5c96656ad3fb9d1ef7a10eca045604
- Additional Documentation: https://github.com/Heisdave/flurry-proof#readme

Video note: official checklist says YouTube link preferred, not required in public wording. GitHub release acceptance is unconfirmed, so YouTube upload remains the safer submit value if Dexter approves that route.

## Description

Flurry Proof is an AI-checked bounty escrow for Web3 communities, built on the Sui Stack.

Community bounties run on trust and screenshots. Contributors hope admins pay, admins hope the work was real, and disputes end in group-chat arguments with no record anyone can check.

Flurry Proof fixes the settlement. A community locks a bounty reward in a shared Move escrow object on Sui, with the brief and its scoring rubric stored on Walrus. A contributor signs in with Google through zkLogin, no seed phrase and no gas money, and submits an evidence bundle that is stored on Walrus so it cannot be edited after the fact. The AI checker scores the proof against the rubric criterion by criterion and writes its verdict report to Walrus. On a verified pass the escrow releases to the contributor in the same transaction. On a fail the bounty reopens, no funds move, and the contributor sees exactly what was missing. After the deadline the creator can refund an unpaid bounty.

The Sui Stack is the engine. Move objects enforce that funds only move on a passing verdict or an expired refund. Walrus makes briefs, proof and verdicts permanent and tamper-evident while on-chain state stays small. zkLogin with Enoki sponsored transactions lets a whole community claim bounties, not only crypto natives.

Every step emits an on-chain event, so brief, proof, verdict and payout stay public and checkable forever. That record is the product: bounties that pay themselves when the work is real.

## Honest state for judges

Move contract and tests are real, and the package is published on Sui testnet. The checker is a deterministic rubric engine with an LLM-judge slot in the same verdict shape. Walrus storage is verified live on testnet. The demo runs the full flow in labelled paper mode. zkLogin and Enoki wiring is designed and needs portal app credentials to go live. Testnet only, no mainnet funds.
