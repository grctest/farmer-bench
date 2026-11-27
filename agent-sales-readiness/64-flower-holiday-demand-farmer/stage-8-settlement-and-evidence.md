# Stage 8 — Settlement and evidence

The final test is whether holiday-pulse sale proceeds land in cash, receivables, NAV or standing across a full year. Price-to-cash is real for profiled crops; no flower holiday path or counterfactual exists.

## What works

- The market close reaches cash through `sellSpotLot` (`markets.ts:663` onward) and `sell_direct` (`market-channels.ts:790-800`), with `settledLotPriceCents` capping the payable price by the graded quote (`market-sale-paths.ts:123-208`).
- The fixed-seed price path is reproducible (`markets.ts:378-452`) and the reference artifact verifies seeded 365-day runs with checked `profitable` flags and hashes (`docs/reference/scripted-year-baseline.json#attempts`, `lat.md/validity-evidence.md:7-11`).
- 113 counterfactuals are published with profitable-seed floors (`lifecycle-drivers-environmental.ts:1454-1458`, `scenario-library.ts#runLensCounterfactual`), including price-path analogues such as `04-price-spike-event-farmer` and `38-direct-channel-farmer`.

## What is broken or missing for an AI agent

- No `lensCounterfactuals` id contains `flower`, `holiday` or `florist`; no published delta proves a flower pulse moving cash.
- No flower close exists, so a seed-1 sale cannot show a non-zero cash effect with an inventory debit; the success criterion is unmeetable.
- Unsold flower inventory never spoils (F-05), so the "unsold perishability" half of the lens has no economic trace.
- Artifact figures (−20,105,289 / −26,548,381 / −13,077,812¢, all unprofitable) disagree with root `README.md:3` (−2,103,118 / −2,968,792 / +431,722¢) — prose drift (F-09).

## How to fix

1. Add a `64-flower-holiday-demand-farmer` lens to `COUNTERFACTUAL_LENSES` (`lifecycle-drivers-environmental.ts:1454`) whose arms differ by a flower price pulse and assert a positive cash/NAV delta through `sell_direct`.
2. Pair it with an unsold-lot arm that asserts a spoilage write-down at `value-added-processing.ts:750-777`.
3. Regenerate `README.md:3` and `lat.md/validity-evidence.md:11` from the artifact.

## Evidence

- `src/farmbench/engine/markets.ts:378-452,663`; `tools/registry/market-channels.ts:790-800`; `engine/market-sale-paths.ts:123-208`; `docs/reference/scripted-year-baseline.json`; `README.md:3`; `lat.md/validity-evidence.md:7-19`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1` (and `--seed 3`). Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); artifact figures quoted from committed JSON only. [[lat.md/validity-evidence#Baselines]]
