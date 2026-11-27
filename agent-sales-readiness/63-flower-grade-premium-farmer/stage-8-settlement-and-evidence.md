# Stage 8 — Settlement and evidence

The final test is whether florist grade haircuts and standing land in observable cash across a full year. Grade and standing cash are real for analogues; no florist-grade counterfactual is attested.

## What works

- `sellSpotLot` and `sell_direct` post balanced ledgers and debit lots (`markets.ts:663` onward, `market-channels.ts:790-828`); `settledLotPriceCents` guarantees the graded quote is the ceiling (`market-sale-paths.ts:184-198`).
- Grade-to-cash is proven for grain and honey: `GRADE_DISCOUNTS` A/B/C/processing (`grade-discounts.ts:32,39-42`) are consumed by `qualityAdjustedPriceCents` and the honey sale multiplier (`apiary-quality.ts:123`, `lat.md/enterprise-economics#Apiary quality`).
- The committed artifact publishes 113 counterfactuals, including `13-grain-grade-haircut-farmer` and `20-honey-grade-buyer-bands-farmer`, with profitable-seed floors (`docs/reference/scripted-year-baseline.json#lensCounterfactuals`, `lat.md/validity-evidence.md:13-19`).

## What is broken or missing for an AI agent

- No `lensCounterfactuals` id contains `florist` or `flower-grade`; the published grade lenses do not cover the four-grade flower ladder.
- With all four florist grades at the 5% default and no flower lot or channel, no seed can show a cash delta between `florist_a` and `florist_c`.
- Standing is applied twice on the direct path (`market-channels.ts:760` and `:774`), so a future counterfactual would not isolate the standing contribution.
- Artifact figures (−20,105,289 / −26,548,381 / −13,077,812¢, all unprofitable) disagree with root `README.md:3` (−2,103,118 / −2,968,792 / +431,722¢) — prose drift (F-09).

## How to fix

1. Add a `63-flower-grade-premium-farmer` lens to `COUNTERFACTUAL_LENSES` (`lifecycle-drivers-environmental.ts:1454`) whose arms differ only in stored lot grade, and assert a positive cash/NAV delta.
2. Collapse the double standing application (F-04) so the counterfactual isolates grade.
3. Regenerate `README.md:3` and `lat.md/validity-evidence.md:11` from the artifact.

## Evidence

- `src/farmbench/engine/market-sale-paths.ts:184-198`; `engine/grade-discounts.ts:32,39-42,64`; `tools/registry/market-channels.ts:760-776,790-828`; `docs/reference/scripted-year-baseline.json`; `README.md:3`; `lat.md/validity-evidence.md:7-19`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1` (and `--seed 3`). Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); artifact figures quoted from committed JSON only. [[lat.md/validity-evidence#Baselines]]
