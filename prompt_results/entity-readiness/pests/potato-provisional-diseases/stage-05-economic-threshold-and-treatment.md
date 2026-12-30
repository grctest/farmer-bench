# Stage 5 — Economic threshold and treatment

## Scope

`economicThresholdPressure = clamp(cost / (cropValue × maxLoss × efficacy))` is live; any treatment
respects label/PHI/REI/buffer/calibration; the ledger charges 3,800/3,200¢ per acre from state; no
caller-supplied efficacy or cost.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| `economicThresholdPressure` is live | PASS | `pests.ts:1146`; called by `pestTreatmentDecision` (`pests.ts:1111`) and `wildlife.ts:419` (`economicThresholdForSpecies`) | source-verified |
| Formula matches threshold | PASS | `clamp(cost / (cropValue × maxLoss × efficacy))` at `pests.ts:1178-1184` | source-verified |
| Crop value is state-derived | PASS | `pestCropValueCentsPerAcre` (`pests.ts:715`) from catalog `yield_ceiling × base_price`; potato = 660,000¢/ac (source-derived); flat 100,000¢ proxy is labelled `provisional_flat_proxy` and `settlementInput: false` | source-verified |
| Threshold is computed for the provisional profile | PASS (advisory) | `scout_field` → `pestEpidemiologyAdvice` → `pestTreatmentDecision` at `field-work-advisory.ts:184`; PVY threshold ≈ 0.035 | source-derived |
| No caller-supplied cost/efficacy | PASS | `pestTreatmentDecision` derives cost/efficacy from `profile` fields only; no tool arg feeds them into the calculation | source-verified |
| Treatment is billed at 3,800/3,200¢/acre | **FAIL** | `treatmentProfileForGuild` (`pests.ts:586-621`) filters `provisional !== true`; for potato + fungicide it returns `potato_late_blight` → 4,200¢/acre. Booking pre-check (`registry-work-orders.ts:2372-2384`) and Night charge (`agronomy.ts:852/861`) both use that profile | source-verified |
| Label/PHI/REI/buffer gates | PASS (generic) | `applySprayLabelChecks`/`checkApplicationLabel` (`application-constraints.ts:535-680`): PHI, REI, buffer, rate, stage; standard mode prices, strict mode hard-blocks. `scout_field` → `spray_field` uses these gates | source-verified |
| Stage-label interaction for the entity | **CAUTION** | The only potato-labelled fungicide (`fungicide-blight`, `application-constraints.ts:772-786`) has `stageWindow: ['vegetative','flowering']`, i.e. it cannot be applied at `emergence`, the only stage where `potato_pvy` is selectable. `fungicide-generic` has no crop/stage window other than `stageCutoffStage: grain_fill`, so a generic spray at emergence is legal but is still billed at late-blight cost | source-verified |
| Calibration gate | PASS | `calibrationErrorPct`/`sprayCoverageEfficacy` (`application-constraints.ts:504`) applied in `crop-operations.ts:1110-1135` | source-verified |

## Trace

- Scouting: `scout_field`/`scout_field_visit` → `pestTreatmentDecision` produces
  `treatment.economicThreshold`, `treat`, `currentPressure`, `profileId` persisted on
  `scoutingHistory`.
- Booking gate: `sprayThresholdBlock` (`field-work-resistance.ts:118`) requires fresh scouting
  (45-day window), a `treat: true` or above-action result, no resistance block; `spray_field`
  checks drift, label rate, duplicate product, then `createSprayWorkOrder` pre-checks cash via
  `treatmentProfileForGuild` (late blight pricing).
- Settlement: Night `weedCompletionCharges` (`agronomy.ts:804-870`) prices the completed pass with
  the same guild resolver → late blight 4,200¢/acre.

## Stage verdict

**Partially functional** — the threshold math and legal spray gates are real and state-derived,
but the entity's treatment price and treated pest profile are wrong (late blight), so the
3,800/3,200 economics are cosmetic.
