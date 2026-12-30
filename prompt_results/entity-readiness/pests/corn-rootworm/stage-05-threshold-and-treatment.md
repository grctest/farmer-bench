# Stage 5 — Economic threshold and treatment

## Scope

`economicThresholdPressure = clamp(cost / (cropValue × maxLoss × efficacy))` is live (it also sets the vertebrate pressure floor) and treatment through a spray work order respects label, PHI/REI/buffer and calibration gates and charges 2,600¢/acre from state.

## Evidence matrix

| Gate | Detail | Evidence |
|---|---|---|
| Threshold formula | `economicThresholdPressure` clamps `cost / (cropValue * maxYieldLossPct * treatmentEfficacy)` to 0..1 | `pests.ts:1146-1184` | `source-verified` |
| Live threshold users | `pestTreatmentDecision` (`pests.ts:1122`), `wildlife.ts#economicThresholdForSpecies` (`wildlife.ts:419`) | `source-verified` |
| Threshold alert | `pestObservationAlerts` builds `pest:threshold:<field>:<profile>` with `enablingTool: 'spray_field'` when `decision.treat` | `pests.ts:749-833` | `source-verified` |
| Treatment charge | `pestTreatmentChargeCents(profile, acres)` = `round(2600 * acres)`; charge posted by `weedCompletionCharges` using `treatmentProfileForGuild` -> `corn_rootworm` (insect guild, corn) and deduped by `ledgerRecordsWeedOrder` | `pests.ts:295-303`, `pests.ts:586-625`, `agronomy.ts:803-869` | `source-verified` |
| Funding pre-check | `spray_field` refuses with `INSUFFICIENT_FUNDS` when `requiredCents > cash + available credit`, returning `requiredCents` and `enablingTool: 'borrow_operating_line'` | `registry-work-orders.ts:2370-2385` | `source-verified` |
| Label gates | `applySprayLabelChecks` (PHI, REI, plant-back, buffer, rate, pollinator, wind, rainfast, etc.) in `createSprayWorkOrder`; `LABEL_VIOLATION` blocks in strict mode; `LABEL_RATE_EXCEEDED` for over-rate | `registry-work-orders.ts:2300-2345`, `work-order-label-checks.ts` | `source-verified` |
| Caller-forgery | no `costPerAcre`/`efficacy` argument in `spray_field` schema; cost/efficacy read from profile | `input-schema-fallbacks.json` (`spray_field`), `pests.ts:852` | `source-verified` |
| No caller timeline | caller cannot backdate PHI/REI; state stamps win | `lat.md/compliance-trade.md` | `source-verified` |

## Trace

1. Scout pressure rises above threshold -> `pestObservationAlerts` emits `pest:threshold` alert with `enablingTool: 'spray_field'`.
2. Agent books `spray_field` (`field-work.ts:348`, phase `M/A/E`) -> `sprayThresholdBlock` (fresh scout, threshold, resistance) -> `createSprayWorkOrder` (label/PHI/REI/buffer/calibration) -> charge reserved/settled at completion by `weedCompletionCharges` (2,600¢/acre).
3. `pestTreatmentDecision` uses `pestLossBand`, which assumes `untreatedLossPct = pressure * maxYieldLossPct` and `preventableLossPct = pressure * maxYieldLossPct * efficacy`.

## Verdict

**Partially functional (source-verified).** The threshold formula, alert and state-derived charge are live. The advisory threshold and the realised live yield response are computed from different models, so the threshold can recommend a spray whose realised benefit is below cost (F-03).

## Findings

- F-03 (Medium): `pestTreatmentDecision`/`pestLossBand` threshold vs realised `fieldPestQuality`/`cumulativeQuality` yield loss.
- F-06 (Low): stage window not published (see stage 9).
