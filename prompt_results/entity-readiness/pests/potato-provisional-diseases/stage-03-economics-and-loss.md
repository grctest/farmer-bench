# Stage 5-6: economic threshold/treatment and crop loss

## Stage 5 - Economic threshold and treatment

**Verdict: partial.**

| Gate | Verdict | Evidence |
|---|---|---|
| `economicThresholdPressure` live | pass (elsewhere) | Live caller is the vertebrate floor in `wildlife.ts:322-338` (`economicThresholdForSpecies`); also used inside `pestTreatmentDecision` (`pests.ts:996-1001`). **source-verified** |
| Caller-supplied cost/efficacy | low risk | `pestTreatmentDecision` accepts optional `treatmentCostCentsPerAcre` / `efficacy` (`pests.ts:967-968`) that override the profile. No production caller passes them (`pests.ts:684-688`, `field-work-advisory.ts:176-181`, `info-economy.ts:707-715`). The dispatcher does not expose these fields. Recorded as a Low hardening finding. **source-verified** |
| Spray respects label/PHI/REI/buffer | pass | `spray_field` invoke checks closed windows, drift (`sprayDriftDecision`), label max rate, duplicates, then `createSprayWorkOrder` applies zone/standard legal blocks (`field-work.ts:364-446`; `registry-work-orders.ts:2036-2084`). **source-verified** |
| Charges 3,800/3,200¢/acre from state | fail | Profile cost is charged only by `weedCompletionCharges`, which skips every non-weed order (`agronomy.ts:776`). A potato fungicide is a `spray` order, so `pestTreatmentChargeCents` is never reached for PVY/blackleg. Actual spray cost is the purchased product inventory, not the profile constant. **source-verified** |

## Stage 6 - Crop loss and quality

**Verdict: fail for PVY/blackleg.**

| Gate | Verdict | Evidence |
|---|---|---|
| Surviving pressure reaches lot quality | no | Potato harvest uses `blightPressure`/`potatoBlightTimingAdjustment` (`crop-completion-harvest.ts:980-1003`). `diseaseSeverityYieldFactor` is used for corn/soy and dry bean/sunflower branches (`:1004-1073`), not for PVY/blackleg. **source-verified** |
| Severe outbreak lowers grade/bushels | no | No PVY/blackleg grade path exists; `potatoBlightTimingAdjustment` can emit `sample`/`US No. 2` only from blight. **source-verified** |
| Settled at every outlet | n/a | Nothing is settled for these profiles, so there is nothing to enforce at outlets. **source-verified** |

The 0.3 / 0.28 `maxYieldLossPct` values do reach `pestQualityFloor`
(`pests.ts:287-293`) when a profile is selected, but selection excludes
provisional profiles from settlement. In an advisory-only scout they shape the
reported floor, not a booked loss.
