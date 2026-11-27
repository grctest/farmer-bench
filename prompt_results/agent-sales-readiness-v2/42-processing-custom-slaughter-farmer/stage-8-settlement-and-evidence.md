# Stage 8 — Settlement and evidence

The final question is whether processing value lands in cash, receivables, NAV or buyer standing over a season. Cash and receivables are real; buyer standing is not touched by this tool, and no committed season artifact exercises processing.

## What works

- The send path posts a `receivables` debit/`livestock_sales` credit (`src/farmbench/tools/registry/markets.ts:1146-1162`) and Night settlement converts it to cash (`src/farmbench/engine/market-system.ts:249,713-773`). Both postings are balanced and cash is recomputed from the ledger.
- Removing head also reduces herd value in the auction-style path; for processing the herd is spliced when all head leave (`markets.ts:1127-1133`). NAV folds cash, receivables and livestock (`src/farmbench/engine/scoring.ts#scoreFarmRun`).
- The four-phase/365-day clock runs 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- `send_to_processing` never calls `recordSaleReputation`, though `src/farmbench/tools/registry/markets.ts:10` imports related helpers and the spot path uses it. Processor-linked dressed value therefore reaches cash but not buyer standing. [[lat.md/community-welfare#Counterparty reputation]]
- `docs/reference/scripted-year-baseline.json:1-45` (seed profits −470,673 / +883,993 / +1,511,275c) and its 12 `mechanicScenarios` (`:48-330`) include no processing case; `src/farmbench/runner/scripted.ts:1013-1216` never calls `send_to_processing`. No published counterfactual shows dressed value changing season NAV. [[lat.md/validity-evidence#Baselines]]
- The slot/usage defect (stage 4) can make a future-dated booking consume the wrong day's capacity, which would distort any season-level processing strategy.

## How to fix

- Call `recordSaleReputation` from `send_to_processing` with a processing counterparty key and the engine payout, and assert standing changes in a seed-1 test.
- Add a `processing_receivable` mechanic scenario that sends on day 1, advances 14 days, verifies `cash` and `receivables` deltas, and publishes score/NAV bands for seeds 1–3 in `scripts/check-reference-year.ts`.

## Evidence

- `src/farmbench/tools/registry/markets.ts:1127-1162`; `src/farmbench/engine/market-system.ts:249,713-773`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `docs/reference/scripted-year-baseline.json:1-45,48-330`; `src/farmbench/runner/scripted.ts:1013-1216`. [[lat.md/validity-evidence#Baselines]] [[lat.md/finance#Ledger]]
- Probe availability: `--seed 1` blocked by EIO; season claims rest on the committed artifact and source.
