# Stage 5 — Photoperiod

## What the agent needs

Day length must actually accelerate or delay flowering-stage transitions for sensitive crops, and the factor must be observable before planting.

## What works

- `photoperiodFactor(dayLength, critical, sensitivity)` (`src/farmbench/engine/phenology.ts:944-962`) is a real bounded function. [runtime-probed] 16 h vs 12 h critical → 1.333; 8 h → 0.667. [source-verified]
- `effectiveGddForDay` consumes it (`:1003-1014`). [source-verified]

## What is broken or missing

- **S-03 (High):** photoperiod is a one-way brake. `photoperiodFactor` can exceed 1 (up to `1+sensitivity`), but `effectiveGddForDay` clamps with `Math.min(1, …)` (`phenology.ts:1006-1013`). [runtime-probed] `effectiveGddForDay(10, undefined, {dayLengthHours:16,...}) = 10`, identical to a 12 h day — long days can never accelerate flowering. Critical hours (12) and sensitivity (1) are hardcoded at `agronomy.ts:183-188`. [source-verified]
- **S-07 (Medium-High):** the response uses the fixed `DAYLIGHT_LATITUDE_DEG = 42`, not the field's latitude or `AMES_ANCHOR`. [source-verified][runtime-probed]

## How to fix

Allow the bounded `1+sensitivity` ceiling for catalog-declared long-day crops; add a catalog response class and critical hours; publish the applied factor and its latitude in observation.

## Renewal (current source)

Stage remains partial: `photoperiodFactor` supports an `allowCeiling` option (`phenology.ts:1003`) and `advanceStandDayWithClimate` forwards `allowPhotoperiodCeiling`, but the live `agronomy.ts:781-798` call passes no ceiling, so long days still cannot accelerate flowering (F3). The fixed 42° latitude is F4.
