# Stage 2 — Yield and protein setup

The agent needs the season's yield and quality outlook before choosing a nitrogen rate: how many bushels the field can make, and what N band lands barley in the 9–12.5% malting window. Yield potential and protein outlook are separate, both live — `yieldPotential` is correctly yield-only, while `get_malting_n_guidance` publishes the real N→protein response. There is no single "quality outlook" object, and yield carries no protein term by design.

## What works

- `yieldPotential` (`src/farmbench/engine/yield.ts#yieldPotential:12-20`) multiplies catalog max yield × soil-class multiplier × planting fitness × seed quality × population factor. Its two production callers set the stand's `yieldPotentialPerAcre` at planting (`crop-completion.ts:578-584`) and in the zoned path (`crop-zones.ts:418`). [[lat.md/crops#Crops and soil#Yield and harvest]]
- The quality side of price is applied downstream, not in `yieldPotential`: `settledValueFactor` in `crop-completion.ts:1067-1075` multiplies harvest quality × contract × malting × disease × frost × skill into the lot's `valueCentsPerUnit` (`:1102-1104`). This is the correct place for protein to move price. [[lat.md/enterprise-economics#Chains and sale paths]]
- `get_malting_n_guidance` derives the protein outlook from live field soil N (`observability.ts:1143-1163`) and returns an 11-point response surface plus an exact in-band rate range (`:1160-1201`) — the agent can plan a target without any live model. [[lat.md/nutrient-herd-detail#Recommendations]]
- `get_soil_status` / `get_soil_report` expose soil nitrate so the guidance has a state-derived N supply (`observability.ts:1216-1249`; field nitrate in `observe.ts:694-696`).

## What is broken or missing for an AI agent

- `yieldPotential` is **calibrated with yield factors only** — no protein, test weight or grade input (`yield.ts:2-20`). The prompt's suspicion that it should be "calibrated with quality, not yield alone, on the sale path" is not how the engine is structured: quality reaches price via `settledValueFactor`, so there is no defect in the sale path, but there is no combined yield×quality outlook exposed to the agent either.
- The guidance tool is read-only and applies no rate (`observability.ts:1135`); converting the published band into an actual fertilize work order is a separate, manual step, and the N-rate that actually lands on the field is only recorded if the fertilize work order binds and completes (`crop-operations.ts:263-280`).
- Protein is provisional: `barleyProteinPctFromNitrogen`'s own docstring calls it a "provisional response surface" (`crop-nutrients.ts:100-104`); no calibration gate asserts the band against a catalog value. [[lat.md/validity#Calibration and performance]]

## How to fix

- Expose a combined `get_quality_outlook` read that returns `yieldPotentialPerAcre` and the projected protein band/grade from current soil N plus the planned rate, citing the same helpers (`yield.ts#yieldPotential`, `crop-nutrients.ts#barleyProteinPctFromNitrogen`) so the agent sees one season outlook.
- Keep `yieldPotential` yield-only but document explicitly in `lat.md/crops` that quality reaches price through `settledValueFactor`, so future audits do not read the split as a defect.
- Add a calibration band for the malting protein response under `CALIBRATION_BANDS` (`validity/calibration.ts`) once external data exists rather than treating the provisional constants as authoritative.

## Evidence

Source-verified: `yield.ts:2-20`; `crop-completion.ts:578-584,1067-1075,1102-1104`; `crop-zones.ts:418`; `observability.ts:1128-1213,1216-1249`; `crop-nutrients.ts:100-123`. No live provider used; fixed-seed driver probe crashed (F-09).
