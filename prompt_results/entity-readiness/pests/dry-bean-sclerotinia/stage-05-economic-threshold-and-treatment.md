# Stage 5 — Economic threshold and treatment

**Stage verdict: Fully functional** (threshold, charge and label gates are state-derived; a caller cannot set cost or efficacy). The crop-value and threshold arithmetic is source-derived.
Evidence: source-verified plus source-derived arithmetic.

## Threshold

`economicThresholdPressure` (`src/farmbench/engine/pests.ts:1146-1182`) returns `clamp(cost / (cropValueCentsPerAcre * maxYieldLossPct * treatmentEfficacy), 0, 1)` (1 when the denominator is 0). It is called by `pestTreatmentDecision` (`pests.ts:1097-1138`), which returns `treat = pressure >= economicThreshold && preventableLossCentsPerAcre > cost`. `pestTreatmentDecision` drives `pestObservationAlerts` (`pests.ts:749-840`), `pestEpidemiologyAdvice` (`field-work-advisory.ts:184`), `scout_field_visit` (`info-economy.ts:825`) and the threshold alert at `observe-alerts.ts:4620`. `economicThresholdPressure` also backs the vertebrate pressure floor (`wildlife.ts`), which is the live consumer called out in `lat.md`.

For dry bean from the catalog (`src/farmbench/catalog/data/crops/dry_bean.json`: 2,000 lb/ac ceiling, 35¢/lb):

- crop value = 70,000¢/ac
- threshold = 3200 / (70000 * 0.25 * 0.6) = **0.3048**
- sunflower (2,200 lb at 25¢ = 55,000¢/ac) threshold = **0.3879**

## Spray booking gates

`createSprayWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:2001+`) derives every input rather than trusting a caller:

| Gate | Behaviour | Evidence |
|---|---|---|
| Product | must be a `crop_protection` product with `per L` pricing in inventory | source-verified |
| Rate | `rate_l_ac > 0`; above catalog max -> `LABEL_RATE_EXCEEDED` (priced warning in standard; hard block in strict) | source-verified |
| Stage | work order stores the field's current crop stage, never a caller stage | source-verified |
| Sprayer hygiene | `changeoverReason` unless an unclean override is allowed | source-verified |
| Inventory / expiry | stock must exist; expired stock refused | source-verified |
| Label | `applySprayLabelChecks` with PHI/REI/plant-back/buffer/crop-unlabeled as default blocks; stage/pollinator/rate/annual/RUP/wind/drift/rainfast/inversion added in strict mode (`compliance-trade.md`; `application-constraints.ts`) | source-verified |
| Duplicate | `duplicateSprayForField` refuses the same product within 7 days -> `DUPLICATE_SPRAY` | source-verified |
| Scouting gate | `sprayThresholdBlock` requires a fresh scouting record for this field (<= 45 days) whose `treatment.treat` is true (or pressure >= actionThreshold), and refuses at resistance >= 0.9 | source-verified |
| Funds | `requiredCents = pestTreatmentChargeCents(profile, acres)` = 3,200¢ * acres; an operating-line route is offered rather than overdraft | source-verified |
| Certification | operator must hold `sprayer_applicator` and `wps_handler` plus the `spray_hand` specialty; enforced at activation | source-verified |
| Caller cost / efficacy | no argument exists for either; the profile is the only source | source-verified |

The charge is posted at Night by `agronomy#weedCompletionCharges` -> `treatmentProfileForGuild` -> `pestTreatmentChargeCents`, and the ledger record is guarded by the work-order order tag so a second tick cannot double-post (`settleAgronomyCharges`).

## Evidence matrix

| Gate | Claim | Source symbol | Class | Result |
|---|---|---|---|---|
| Exposed | `spray_field` accepts the documented args | `field-work.ts:348-359` | source-verified | pass |
| Reachable | `spray_field` phase `M/A/E`, domain `field_work` | `field-work.ts:351` | source-verified | pass |
| Executed | booking refuses stale scouting / low threshold | `sprayThresholdBlock` (`field-work-resistance.ts`) | source-verified | pass |
| Effective | 3,200¢/ac is charged from state | `pestTreatmentChargeCents` via `weedCompletionCharges` | source-verified | pass |
| Non-forgeable | no caller cost/efficacy accepted | `createSprayWorkOrder` arg reads | source-verified | pass |
| Label | PHI/REI/buffer/crop hard blocks | `applySprayLabelChecks` | source-verified | pass |

**Caveat carried to stage 6:** the charge and the threshold are consistent with a 25% maximum loss, but the harvest grading haircut (SCL-05) can exceed it.
