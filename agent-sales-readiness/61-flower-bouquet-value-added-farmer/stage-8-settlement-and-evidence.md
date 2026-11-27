# Stage 8 — Settlement and evidence

The final test is whether bouquet/wreath finished-good cash lands in cash, receivables, NAV or buyer standing across a full year. The analogue posting is real; the flower path and its evidence are absent.

## What works

- `sellSpotLot` posts the balanced `cash`/`inventory`/sales ledger and debits the lot (`markets.ts:179-189`, `engine/markets.ts:663` onward); `recordBuyerSale` (`markets.ts:190-194`, `buyer-standing.ts:138-144`) moves standing.
- `processValueAddedBatch` capitalizes labour/energy into the finished lot and posts `inventory`/`cash` (`value-added-processing.ts:645-664`), so finished-good NAV includes real transformation cost.
- `advanceProcessingNight` (`value-added-processing.ts:732-804`) recognizes spoilage as a `losses`/`inventory` write-down, keeping NAV reconciled.
- The committed artifact publishes 113 fixed-seed counterfactuals, including `41-value-added-goods-farmer` (`docs/reference/scripted-year-baseline.json#lensCounterfactuals`), proving the analogue seam.

## What is broken or missing for an AI agent

- No bouquet/wreath line, product id or price exists, so no flower finished lot can be produced, aged or sold; the success criterion (non-zero cash with matching inventory debit) cannot be demonstrated for this persona.
- No `lensCounterfactuals` id contains `bouquet`, `wreath`, `flower` or `florist`; the analogue lens does not cover this seam.
- Even with a line, the sale bypasses `settledLotPriceCents` (`markets.ts:179-189`), so a source-grade-preserving counterfactual would show no price delta — the grade-to-cash link would remain unattested.
- Artifact profit figures (−20,105,289 / −26,548,381 / −13,077,812¢, all unprofitable) disagree with root `README.md:3` (−2,103,118 / −2,968,792 / +431,722¢), i.e. prose drift (F-10).

## How to fix

1. Add a `61-flower-bouquet-value-added-farmer` lens to `COUNTERFACTUAL_LENSES` (`lifecycle-drivers-environmental.ts:1454`) with careful/control arms differing only in source grade, and assert a positive cash or NAV delta through `sell_finished_good`.
2. Route the sale through `settledLotPriceCents` (F-04) so the counterfactual grade actually prices.
3. Regenerate `README.md:3` and `lat.md/validity-evidence.md:11` from the committed artifact.

## Evidence

- `src/farmbench/tools/registry/markets.ts:179-194`; `engine/markets.ts:663`; `engine/value-added-processing.ts:645-664,732-804`; `docs/reference/scripted-year-baseline.json`; `README.md:3`; `lat.md/validity-evidence.md:7-19`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1` (and `--seed 3`). Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); artifact figures quoted from the committed JSON only. [[lat.md/validity-evidence#Baselines]]
