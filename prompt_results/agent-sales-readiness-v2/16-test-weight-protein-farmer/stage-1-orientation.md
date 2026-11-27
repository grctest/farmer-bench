# Stage 1 — Orientation

Check: Does `buildObservation` expose test weight, protein band and the quality-price schedule before sale?

## What works

Grain sale rows publish `grade`, `proteinPct`, `testWeightLbPerBu`, `gradeDiscountRate`, `netQuoteCentsPerUnit`, `spotQuoteCentsPerUnit` and `enablingTool: 'sell_spot'` from `readGrainLotQuality` and `canonicalGradeDiscountRate` (`src/farmbench/engine/observe-views.ts:620-680`; `src/farmbench/engine/harvest.ts:657-683`). [[lat.md/crops#Crop quality and rotation memory]]

## What is broken or missing for an AI agent

There is no published quality-price schedule tool: the agent must read `GRADE_DISCOUNTS` from code, and `get_market_offers` (`tools/registry/observe.ts:1550-1581`) still shows an unhaircut market price. Sales slices are capped at 4 rows / 900 chars (`observe-views.ts:320-328,361-371`) and may prune the quality fields.

## How to fix

Add `get_grade_schedule` over `GRADE_DISCOUNTS`, stop pruning quality fields, and derive `get_market_offers` quotes from `spotQuoteForLot`.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
