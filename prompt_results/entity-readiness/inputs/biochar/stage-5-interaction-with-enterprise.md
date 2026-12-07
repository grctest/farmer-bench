# Stage 5 — Interaction with the enterprise

Goal: the amendment's effect reaches yield/quality at the right stage, and dependent reads consume persisted truth rather than a caller label.

## Evidence matrix

| Effect | Symbol (file:line) | Evidence |
|---|---|---|
| Uptake multiplies quality | `agronomy.ts:1762` `amendmentUptakeFactor(field, completedClock)` inside `physicalQualityRaw` | source-verified |
| Water-holding multiplies water quality | `agronomy.ts:2004-2009` `amendmentWaterFactor(field, completedClock)` | source-verified |
| Slow-release N credit | `crop-nutrients.ts:42-59` `amendmentNitrogenCreditPerTick`; applied `agronomy.ts:1363-1374` | source-verified |
| Credit amortised over duration | `crop-nutrients.ts:52-56` uses `amendmentDurationDays × 4` ticks | source-verified |
| Reads use persisted records | `soil-amendments.ts:478-519` iterate `field.amendments` filtered by `isActive` | source-verified |
| Water balance / leaching read amendments? | `soil.ts:492-515` `nitrateLeachingKgHa` and `:1369-1377` `coverFractionForField` take no amendment argument | source-verified |

## Trace

The quality multiplier is applied in the agronomy per-tick pass from the persisted `field.amendments`; the caller's application is not trusted. The N credit is spread evenly across the authored window so one application cannot bank more than its published credit.

## Assessment

Uptake, water-holding and N credit are live at the right stage. However, the prompt's note that `coverFractionForField`/`nitrateLeachingKgHa` are "live soil-effect authorities for long-duration amendments" is not supported by source: neither reads amendments, so biochar does not change infiltration/runoff or leaching directly. That is **BC-03 (Medium)**. Stage verdict: **partially functional**.
