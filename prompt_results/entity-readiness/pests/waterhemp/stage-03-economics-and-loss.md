# Stage 5-6: economic threshold, treatment and crop loss

## Stage 5 - Economic threshold and treatment

**Verdict: partial.**

| Gate | Verdict | Evidence |
|---|---|---|
| `economicThresholdPressure` live | pass (elsewhere) | Vertebrate floor at `wildlife.ts:330`; also inside `pestTreatmentDecision` (`pests.ts:996-1001`). **source-verified** |
| Waterhemp threshold used | pass | `scoutingPressureBlock` resolves the crop profile and compares to `profile.actionThreshold` (`field-work-resistance.ts:77-101`); treatment decision uses `pestTreatmentDecision` in scout advice and paid visits. **source-verified** |
| Caller-supplied cost/efficacy | low risk | Optional overrides exist (`pests.ts:967-968`) but no production caller passes them. Low finding. **source-verified** |
| Spray label/PHI/REI/buffer gates | pass | `spray_field` invoke + `createSprayWorkOrder` legal blocks (`field-work.ts:364-446`; `registry-work-orders.ts:2036-2084`). **source-verified** |
| Charges 1,800¢/acre from state | partial | `weedCompletionCharges` charges `pestTreatmentChargeCents(profile, acres)` when `field.cropQuality.settledPestProfileId` names a profile and the order is chemistry or the profile is a weed (`agronomy.ts:788-808`). The settled id can be a disease/insect profile, in which case the herbicide pass is billed that profile's price, not waterhemp's 1,800. **source-verified** |

## Stage 6 - Crop loss and quality

**Verdict: partial.**

| Gate | Verdict | Evidence |
|---|---|---|
| Surviving pressure reaches lot quality | pass (generic) | `fieldPestQuality` feeds `pestQuality` into the daily quality product (`agronomy.ts:1631-1674`, `:2026`; `phenology.ts:740-748`), which drives `cumulativeQuality` and harvest `quality.valueFactor`. **source-verified** |
| Species max loss scales the loss | partial | `pestQualityFloor` uses `profile.maxYieldLossPct` as a **floor**: untreated quality is `max(floor, pestQuality(pressure))` (`pests.ts:287-293`, `agronomy.ts:1063-1069`). It is not a proportional species loss; 0.3 only caps how far pressure can drag quality. **source-verified** |
| Severe outbreak lowers grade/bushels | partial | Quality falls, but no waterhemp-specific grade gate exists; the profile-specific `pestSettledValueFactor` is skipped for weeds when `diseasePressure <= 0` (`crop-completion-harvest.ts:1245-1253`). **source-verified** |
| Settled at every outlet | pass (through lot quality) | The lot carries the quality-derived value into all sale outlets; there is no separate weed-only settlement to enforce. **source-verified** |

The weed seedbank penalty (`0.2 * weedSeedbank`, `agronomy.ts:1022`) is the
most concrete persisted waterhemp cost, alongside the generic pressure read.
