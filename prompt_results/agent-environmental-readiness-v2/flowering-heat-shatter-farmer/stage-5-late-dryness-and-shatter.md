# Stage 5 — Late dryness and shatter

## What the agent needs

Late-season dry weather must produce a shatter loss that reduces standing crop before harvest, and the risk must be visible before settlement.

## What works

- `shatterLossFactor(moisturePct, daysDelayed)` (`timing-curves.ts:677-691`) is real: [runtime-probed] dry 12% moisture × 5 days → 0.96, wet 30% → 0.98. [source-verified]
- Called at settlement in `crop-completion-harvest.ts:537` (soybean uses `soybeanShatterBushelsPerAcre`); a calibrated soybean shatter curve exists (`calibrated-weather.ts:471-481`). [source-verified]
- NEW: `get_field_harvest_outlook` predicts moisture per field from field-resolved weather (`quotes.ts:1043-1085`). [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Yield and harvest`, `lat.md/weather.md#Weather and climate#Field weather`. [source-verified]

## What is broken or missing

- **F-05 (Medium, partial):** harvest moisture still derives from `dailyWeather` (`crop-completion.ts:515,549`), not the regime-aware `weatherForRunDay`; `FieldObservation` has no `shatterRiskPct`. The new outlook tool mitigates perception but is not wired to settlement or to a shatter-risk signal. [source-verified]

## How to fix

Use the regime-aware authority for drydown; publish projected moisture and `shatterRiskPct` with `enablingTool: harvest_field`.

## Renewal (current source)

Stage is functionally live but not fully observable: `crop-completion.ts:522,563` now uses `weatherForRunDay` for drydown and `shatterLossFactor` is applied (`crop-completion-harvest.ts:537`), but `shatterRiskPct` is absent from `FieldObservation` (F4). The former regime-blind settlement gap is resolved.
