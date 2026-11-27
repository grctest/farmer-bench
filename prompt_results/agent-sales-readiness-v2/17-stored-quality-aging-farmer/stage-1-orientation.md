# Stage 1 — Orientation

Check: Does `buildObservation` show stored days, current grade and expected degradation before the agent decides?

## What works

Grain sale rows show `grade`, `gradeDiscountRate`, `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `netQuoteCentsPerUnit` and `spotQuoteCentsPerUnit` (`src/farmbench/engine/observe-views.ts:620-680`). [[lat.md/crops#Crop quality and rotation memory]]

## What is broken or missing for an AI agent

The lot's stored date (`storageQuality.storedYearIndex`/`storedDay`, used by `market-system.ts:113-129`) is not published in the sales slice, so the agent cannot compute `daysInStorage` or the next grade threshold without a separate read. No `expectedGradeNextTick` field exists.

## How to fix

Publish `daysInStorage`, `nextGradeThresholdDays` and a dry-to-price projection in the grain sale observation.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
