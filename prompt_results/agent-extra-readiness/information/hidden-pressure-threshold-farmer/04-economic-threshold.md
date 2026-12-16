# Stage 4 — Economic threshold

Question: does `economicThresholdPressure` actually feed a treatment decision?

## What works

- `src/farmbench/engine/pests.ts#economicThresholdPressure` computes the pressure at which a treatment's prevented loss repays its cost from crop value, max yield-loss share, treatment cost and efficacy. Live callers: `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` (line 328) and the pest-loss path in `src/farmbench/engine/pests.ts` (line 1084) (source-verified).
- In wildlife, `wildlifeTreatmentDecision` uses the threshold to set `treat = effectivePressure >= economicThreshold && netBenefit > 0`, and `wildlifeFieldFactor` ignores species below their pressure floor - so the threshold changes real damage and control payback.
- `install_wildlife_control` refuses below threshold when `requireEconomicPayback` is set (engine line ~704).

## What is broken or missing

- The threshold is a pure function of published constants, so it is not a secret; the pressure compared against it is the hidden draw (Stage 6).

## Evidence

- Source-verified: `pests.ts` lines 1084–1130; `wildlife.ts` lines 300–360, 690–710.
