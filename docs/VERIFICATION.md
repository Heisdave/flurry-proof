# Verification log (checked 22 Dec 2026)

## CLAY Hackathon III, official site

Source: https://hackathon.lofitheyeti.com (fetched 22 Dec 2026)
- Lofi x Sui, solo or team, Sui Stack: Sui, Walrus, DeepBook.
- Required: project title, description, 1:1 logo (JPG/PNG), public GitHub repo, demo video 3-5 min max (YouTube preferred).
- Optional: additional documentation, website (highly recommended), package ID.
- Not on the page: exact deadline, judging criteria, eligibility by country, payout terms.
- Third-party calendar (Coindar) lists submission close 31 Dec 2026. Internal target stays submit-ready by 30 Dec WAT.

## Sui current docs

- Testnet full node gRPC `https://fullnode.testnet.sui.io:443`, faucet via `sui client faucet` (proof-of-work, rate-limited, 1 SUI per request) or faucet.sui.io. JSON-RPC is deprecated/removed; new code uses `SuiGrpcClient`. Source: https://docs.sui.io/getting-started/onboarding/first-contract and https://docs.sui.io/references/cli/cheatsheet
- Move 2024 edition, `sui move build` / `sui move test`.

## Walrus current docs

- Public testnet publisher/aggregator HTTP API: `PUT $PUBLISHER/v1/blobs?epochs=5&permanent=true`, `GET $AGGREGATOR/v1/blobs/<id>`. No public unauthenticated mainnet publisher. Source: https://docs.wal.app/docs/http-api/storing-blobs and https://docs.wal.app/docs/system-overview/public-aggregators-and-publishers
- Live smoke test 22 Dec 2026: verdict blob stored and read back, hash matched.
  - blobId: `cuqhrSUUvxomBkOBR1EBO5xFsjnRoG9jBX-APueq26Y`
  - read: https://aggregator.walrus-testnet.walrus.space/v1/blobs/cuqhrSUUvxomBkOBR1EBO5xFsjnRoG9jBX-APueq26Y

## zkLogin / Enoki current docs

- Enoki: zkLogin (Google OAuth to Sui address, managed salt + proofs) plus sponsored transactions. Public key in browser, private key server-only, sponsor allowlists Move targets. Source: https://docs.enoki.mystenlabs.com/ts-sdk/sponsored-transactions and https://docs.sui.io/sui-stack/zklogin-integration/consumer-app-zklogin
- Needs Enoki portal app + Google OAuth client ID before live wiring. Not faked in this MVP.

## Local test evidence

- `node test/run_tests.js`: 9/9 pass (checker pass/fail, escrow release once, fail-reopen-retry, self-claim block, deadline guards, refund rules, 48h verdict grace).
- Move tests: `sui move test` (sui 1.86.1 testnet toolchain) 4/4 pass: pass releases escrow, fail reopens with funds locked, creator self-claim blocked, expired refund. Only warnings are deprecated test-clock helpers in tests.
