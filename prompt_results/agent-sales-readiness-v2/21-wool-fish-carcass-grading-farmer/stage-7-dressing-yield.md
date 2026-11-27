# Stage 7 — Dressing yield

The agent needs two lots with different dressing yields under `--seed 1` and a real price gap. **Broken:** dressing yield is a fixed literal per species, there is no lot or herd field for it, and no observation exposes it, so the required yield comparison cannot be made.

## What works

- `send_to_processing`'s payout basis is explicit and auditable: feedlot carcass at 62% dressing, pork at 74%, broiler meat at 72% (`src/farmbench/tools/registry/markets.ts:1029-1041`), multiplied by live weight and the catalog product price (`:1026-1035`). The `payoutBasis` string is returned in the tool data.
- A separate book-value helper applies a 74% dressing share when minting cull lots (`src/farmbench/tools/livestock/registry-livestock-depth.ts:109-120`), so the concept exists in two places.
- Accepted payouts are real receivables collected into cash (`markets.ts:1146-1162`; `market-system.ts` collection hooks). [[lat.md/events-markets#Markets and prices]]

## What is broken or missing for an AI agent

- **F-02:** there is no `dressingYieldPct` anywhere in `src/` outside the two hardcoded payout sites; no herd, lot, work-order or observation field stores a realized yield. `--seed 1` therefore always produces the same 0.62/0.74/0.72, so "compare lots with different yields" has no subject.
- The processing payout ignores `gradeMultiplier` (`markets.ts:1112-1115`), so even with a variable grade the processing route would not transmit it (F-01/F-05).
- The book-value 0.74 helper and the payout 0.74 literal are independent copies; a future rebalance can make book value and cash disagree without any invariant catching it. [[lat.md/enterprise-economics]]

## How to fix

1. Add a bounded, state-derived `dressingYieldPct` to the herd or processing lot (e.g. from weight, condition, welfare and species band), persist it on the minted lot, and echo it in `buildObservation`.
2. Replace the three literals in `markets.ts:1031,1035,1039` and the book-value helper with that single field; derive one canonical per-species table with provenance.
3. Add a seed-1 counterfactual test: same herd/head count at two persisted yields must produce strictly different `welfareAdjustedPayoutCents` and terminal cash/NAV.

## Evidence

`src/farmbench/tools/registry/markets.ts:1026-1041,1112-1115,1146-1162`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:109-120`; `src/farmbench/engine/observe.ts:571-593` (no yield field). [[lat.md/enterprise-economics]] Probe unavailable (shared-mount EIO), see folder README.
