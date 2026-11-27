# Stage 10 — Byproducts and manure (beef cow-calf)

Intent: 25 kg/head/day manure via tick, pasture vs confined flow distinct, setback/capacity respected.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| 25 kg/head/day | source-verified | `animals.json` 25; `calibrated-livestock.ts:62` 25. |
| Tick accumulation | source-verified | `advanceHerdForTick:663`; nutrient accounting via `nutrient-herd-detail`. |
| Flow distinction | source-verified | pasture deposition vs barn manure handled in nutrient modules; separate from bedding care ledger. |
| Cross-phase persistence | not re-probed | no dispatcher run. |

## Fix / regression
Add seeded tick probe for `head × 25` kg/day and `endPhase` persistence; ensure setback rules apply at land application.
