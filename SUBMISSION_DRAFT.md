# CLAY Hackathon III submission draft: Flurry Proof

Status: DRAFT ONLY. Nothing registered, submitted or posted. Final preview
needs Dexter's explicit yes on the exact fields below before any submission.
Target: submit-ready by 30 Dec 2026 WAT (site states no exact deadline;
third-party calendar lists 31 Dec close).

## Form fields (per hackathon.lofitheyeti.com checklist, verified 22 Dec 2026)

- **Team / Project Lead Name:** Dexter
- **Email Address:** [DEXTER TO CONFIRM which email]
- **Primary Contact Handle:** @heisdave01 [confirm platform the form expects]
- **Project Title:** Flurry Proof
- **Track:** AI product
- **Project Logo:** assets/logo.png (1:1, 1024x1024)
- **Public GitHub Repository:** [NEEDS Dexter yes to create/push public repo]
- **Demo Video:** [NEEDS recording, 3-5 min, YouTube preferred. Script ready: docs/DEMO_SCRIPT.md]
- **Website:** optional, highly recommended. Demo is a single HTML file, hostable on GitHub Pages with the repo. [NEEDS yes]
- **Package ID:** optional. [Testnet publish pending decision below]

## Description (paste-ready, no em dashes, no location/student/device wording)

Flurry Proof is an AI-checked bounty escrow for Web3 communities, built on the Sui Stack.

Community bounties run on trust and screenshots. Contributors hope admins pay, admins hope the work was real, and disputes end in group-chat arguments with no record anyone can check.

Flurry Proof fixes the settlement. A community locks a bounty reward in a shared Move escrow object on Sui, with the brief and its scoring rubric stored on Walrus. A contributor signs in with Google through zkLogin, no seed phrase and no gas money, and submits an evidence bundle that is stored on Walrus so it cannot be edited after the fact. The AI checker scores the proof against the rubric criterion by criterion and writes its verdict report to Walrus. On a verified pass the escrow releases to the contributor in the same transaction. On a fail the bounty reopens, no funds move, and the contributor sees exactly what was missing. After the deadline the creator can refund an unpaid bounty.

The Sui Stack is the engine. Move objects enforce that funds only move on a passing verdict or an expired refund. Walrus makes briefs, proof and verdicts permanent and tamper-evident while on-chain state stays small. zkLogin with Enoki sponsored transactions lets a whole community claim bounties, not only crypto natives.

Every step emits an on-chain event, so brief, proof, verdict and payout stay public and checkable forever. That record is the product: bounties that pay themselves when the work is real.

## Honest state for judges (also in README)

Move contract and tests are real. The checker is a deterministic rubric
engine with an LLM-judge slot in the same verdict shape. Walrus storage is
verified live on testnet. The demo runs the full flow in labelled paper
mode. zkLogin/Enoki wiring is designed and needs portal app credentials
to go live. Testnet only, no mainnet funds.

## Pre-submit decisions for Dexter (final preview)

1. Confirm email + contact handle for the form.
2. Yes/no: create public GitHub repo and push (repo name suggestion: flurry-proof).
3. Yes/no: publish Move package to Sui testnet for a Package ID (free faucet SUI, throwaway testnet wallet, no mainnet).
4. Demo video: approve script, then record in Offbeat Bobbin voice and upload to YouTube.
5. Yes/no: host demo on GitHub Pages as the website link.
6. Enoki portal app + Google OAuth: only if we want live zkLogin before submitting. Adds setup time inside the cap; demo works without it.
7. Final yes on exact form fields before pressing submit. Nothing goes public before that.
