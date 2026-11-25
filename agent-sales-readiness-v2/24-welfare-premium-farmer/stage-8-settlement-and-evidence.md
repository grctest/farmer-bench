# Stage 8 — Settlement and evidence

The agent needs a fixed-seed 365-day year showing welfare value landing in cash, receivables, NAV or buyer standing. **Partly works:** the monetary paths are live, but the committed welfare mechanic scenario sells a crop lot and no counterfactual isolates the premium, so the persona's edge is not published.

## What works

- Welfare-priced sales post real `cash`/`receivables` with inventory and gain/loss reconciliation (`src/farmbench/tools/livestock/registry-livestock-sales.ts:843-896`); processor deliveries post `receivables` collected by `market-system.ts` (`src/farmbench/tools/registry/markets.ts:1146-1162`).
- Buyer standing moves on every sale via `recordSaleReputation` (`registry-livestock-sales.ts:877-896`) and on residue failures (`:374-439`); `reputationPriceMultiplier` prices sale history in `src/farmbench/engine/market-sale-paths.ts:123-137`. [[lat.md/community-welfare#Counterparty reputation]]
- `docs/reference/scripted-year-baseline.json:14-44` records the full-year reference (seed 1 −470,673, `profitable:false`; seeds 2/3 +883,993/+1,511,275) and `:176-208` a `certification_welfare_sale` mechanic scenario with `targetAccount:'cash'`, `targetValueFlowCents:50000` and `ledgerBalanced:true`. [[lat.md/validity-evidence#Baselines]]
- The 4-phase/1460-tick clock is intact (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- **F-06:** the `certification_welfare_sale` scenario calls `get_welfare_report` but sells a crop lot with `sell_spot` (`src/farmbench/runner/scripted.ts:1103-1119`), so no welfare multiplier is applied; the artifact has no `welfareScore`/`welfareMultiplier` field and `src/farmbench/engine/scoring.ts#scoreFarmRun` has no welfare term.
- **F-05/F-07:** no sub-50 arm exists, and the night pickup penalty keys off `healthPct` rather than the derived score, so even a published premium would not capture the full welfare value flow.
- **F-09:** the fixed-seed probe is blocked by shared-mount EIO; no fresh transcript is available.

## How to fix

1. Add paired welfare scenarios to `src/farmbench/runner/scripted.ts` — one herd above 65, one below 50 — that sell via `sell_product`, and publish `welfareScore`, `welfareMultiplier`, `cashCents` and hashes in `docs/reference/scripted-year-baseline.json`.
2. Add a welfare NAV/standing bucket so the premium is attributable, and align the night pickup penalty with the derived score. [[lat.md/validity#Calibration and performance]]
3. Re-run the seed-1 probe once the mount is stable and attach the above-65 vs below-50 cash transcript. [[lat.md/validity#Publication gates]]

## Evidence

`docs/reference/scripted-year-baseline.json:14-44,176-208`; `src/farmbench/runner/scripted.ts:1103-1119`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:843-896`; `src/farmbench/tools/registry/markets.ts:1146-1162`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/livestock.ts:595-610`. [[lat.md/validity-evidence#Baselines]] Probe unavailable (shared-mount EIO), see folder README.
