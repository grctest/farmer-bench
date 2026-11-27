# Same-mode resistance

Resistance helpers are now wired into the standard agronomy path; a same-mode streak degrades efficacy through a bounded factor.

- **S** `src/farmbench/engine/pests.ts#projectResistanceTrajectory` is called from `src/farmbench/engine/agronomy.ts:333`, where completed spray work orders are grouped by `sprayModeOfAction(effectData)` and prior uses per mode feed the trajectory; `#pestTreatmentDecision` is called from `src/farmbench/tools/registry/field-work-advisory.ts:163`. `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` (`:1527`) is called at `agronomy.ts:393` with `underDosed`, `sameModeStreak` and `tankMixConflict`, and `#RESISTANCE_SAME_MODE_TRIP = 2` (`:1516`). **STALE:** earlier claim that both helpers were dead on `standard`.
- **R** direct engine probe: `resistanceFactorAfterSpray(0,{underDosed:false,sameModeStreak:3,tankMixConflict:false}) = 0.2`; with `sameModeStreak:1` it is `0`; `RESISTANCE_SAME_MODE_TRIP` is `2`. Five product modes are published (`herbicide-broadleaf/grass`, `insecticide-generic`, `fungicide-generic/blight`).
- **S** `lat.md/precision-agronomy.md#Pest pressure` and `lat.md/crop-operations.md#Field spray efficacy and over-application` describe the trajectory; no constant was weakened during this audit.
- **R** no full-season treadmill yield comparison was executed in this pass; realised yield degradation is source-derived from the agronomy call chain, not measured here.

Verdict: same-mode repetition is penalised in code; the remaining question is calibration, not reachability.
