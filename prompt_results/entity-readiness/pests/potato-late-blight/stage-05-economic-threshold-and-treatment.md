# Stage 5 — Economic threshold and treatment

**Status:** PASS (source-verified)

## Claim

`economicThresholdPressure = clamp(cost / (cropValue × maxLoss × efficacy))`
is live (it is the vertebrate pressure floor and the scouting/treatment
decision threshold). A treatment is booked through `spray_field`, respects
label/PHI/REI/buffer/rainfastness gates, charges the state-derived profile cost
(4,200 ¢/acre for potato late blight), and refuses caller-supplied economics.

## Evidence matrix

| Gate | Anchor | Finding | Class |
|---|---|---|---|
| Threshold math | `pests.ts:1146` `economicThresholdPressure` | Validates inputs; `preventable = value × maxLoss × efficacy`; returns `clamp(cost/preventable, 0, 1)`. For potato: `4200 / (660000×0.5×0.7) ≈ 0.018`. | source-verified |
| Live threshold consumers | `pests.ts:1122` `pestTreatmentDecision`; `wildlife.ts:419` `economicThresholdForSpecies` | Scouting/advisory and vertebrate pressure floor both call it. | source-verified |
| Potato breakeven value | catalog `crops/potato.json` `yield_ceiling 550 cwt/ac × base_price 1200 ¢/cwt`; `pests.ts:715` `pestCropValueCentsPerAcre` | State-derived 660,000 ¢/acre (no caller override). | source-verified |
| Spray booking gate | `field-work.ts:348` `spray_field` → `sprayThresholdBlock` (`field-work-resistance.ts`) | No fresh scouting → `ENABLING_TOOL_REQUIRED` (`SCOUT_REQUIRED`, `enablingTool: 'scout_field'`); stale >45 d → same; `treatment.treat === false` → `BELOW_ACTION_THRESHOLD`; resistance ≥0.9 → `RESISTANCE_LIMIT`; consult conflict → `BELOW_ACTION_THRESHOLD`. | source-verified |
| Duplicate treatment | `field-work.ts` `duplicateSprayForField` | Refuses a completed pass with the same product on the field → `DUPLICATE_SPRAY` (non-destructive). | source-verified |
| Label/PHI/REI/buffer | `registry-work-orders.ts#createSprayWorkOrder` → `sprayLegalContextWithBuffer`, `checkStandardSprayBlocks`, `checkZoneSprayBlocks`, `applySprayLabelChecks`; `application-constraints.ts` `CROP_PROTECTION_LABELS['fungicide-blight']` | `fungicide-blight`: max 1.2 L/ac, PHI 7 d, rainfast 4 h, buffer 20 m, `stageWindow ['vegetative','flowering']`, `crops ['potato']`; hard blocks return `LABEL_VIOLATION`; rate above max → `LABEL_RATE_EXCEEDED`. | source-verified |
| Drift gate | `field-work.ts` `sprayDriftDecision` (new helper) | Refuses a high-risk drift window with `PRECONDITION_FAILED` and `enablingTool: 'get_drift_risk'`. | source-verified |
| Calibration | `crop-operations.ts` sprayer completion (line ~900) + `registry-work-orders.ts` `calibrationDaysAgo` | Overdue sprayer is an *over-application* effect (`sprayerAppliedRateErrorPct`), not a block; the extra chemical bill and rate effect both derive from state. | source-verified |
| Charge is state-derived | `agronomy.ts:804` `weedCompletionCharges` → `treatmentProfileForGuild(potato,'disease')` → `pestTreatmentChargeCents(profile, acres)` | Charges `profile.treatmentCostCentsPerAcre × acres = 4,200 × acres`, deduped by ledger order tag and posted at Night (`settleAgronomyCharges`). | source-verified |
| Insufficient funds | `registry-work-orders.ts:2379` | `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`, checked against `cash + (operatingLine − debt)`. | source-verified |
| Caller-forged efficacy/cost | `spray_field` schema (`schemaWithExtraArgs` + fallback keys) | No `efficacy`, `cost`, `treatmentCost` or `profileId` argument; label/cost/profile come from catalog/state. Not a finding. | source-verified |

## Notes

- `economicThresholdPressure` caps at 1 when `preventable ≤ 0`, so a zero-value
  crop can never trigger treat. Good failure mode.
- See F-05: the spray gate's fallback `scoutingPressureBlock` calls
  `pestProfileForCrop` without `stage`, so a potato spray at `mature`/`emergence`
  can still book if recorded pressure ≥ 0.15.
