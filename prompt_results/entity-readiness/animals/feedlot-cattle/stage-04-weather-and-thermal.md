# Stage 4 — Weather and thermal conditions (feedlot)

Intent: THI suppresses intake/gain; heat warning observable; stress carries to carcass weight.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Heat intake | runtime-probed | `heatIntakeFactor(38)=0.7`; humidity uplift at `livestock-ration.ts:817-844`. |
| Tick consumption | source-verified | `livestock-tick.ts:236-237,739`; `livestock-husbandry.ts:214`. |
| Gain/weight carry-through | source-verified | gain multiplier affects persisted `avgWeightKg` in `advanceHerdForTick:663`; `beefCarcassGrade` and sale price use persisted weight (`livestock-processing.ts:209-243`). |
| Observation | source-verified | observe-alerts heat bands; no dispatcher probe. |

## Works / gaps
Thermal stress is numeric and reaches the graded carcass. No dedicated mud/cold-pen penalty symbol found (Medium).

## Fix / regression
Add `penMudDepth`/`ventilation` state to heat load and observation. +: moderate THI full intake; −: heatwave lowers weight and grade.
