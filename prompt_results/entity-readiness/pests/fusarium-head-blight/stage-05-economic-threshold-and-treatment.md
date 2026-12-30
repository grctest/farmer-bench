# Stage 5 — Economic threshold and treatment

## Scope

Verify `economicThresholdPressure = clamp(cost / (cropValue × maxLoss × efficacy))` is live (it sets the vertebrate pressure floor) and that a treatment through a spray work order respects label, PHI/REI/buffer and calibration gates and charges 2,400¢/acre from state. A caller-supplied efficacy or cost is a finding.

## Verdict: Fully functional (source-verified; one compliance-trap finding)

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
|---|---|---|---|
| Threshold formula | `pests.ts#economicThresholdPressure` (1146) | source-verified | pass — `clamp(cost / (cropValue × maxLoss × efficacy), 0, 1)`; returns 1 when preventable ≤ 0; validates finite/non-negative inputs |
| Threshold live | `pests.ts#pestTreatmentDecision` (1097) | source-verified | pass — publishes `economicThreshold`, `preventableLossPct`, `netBenefitCentsPerAcre`, `treat = pressure ≥ threshold && preventable > cost`; used by scouting, alerts and `info-economy` |
| Threshold gates the booking | `tools/registry/field-work-resistance.ts#sprayThresholdBlock` (118) | source-verified | pass — refuses when `treatment.treat === false` (`BELOW_ACTION_THRESHOLD`) or scouting is missing/stale (`ENABLING_TOOL_REQUIRED` / `SCOUT_REQUIRED`) |
| Vertebrate pressure floor | `wildlife.ts:419` | source-verified | pass — `wildlifeFieldFactor` calls `economicThresholdPressure` |
| Treatment cost from state (2,400¢/acre) | `pests.ts#pestTreatmentChargeCents` (295) → `agronomy.ts#settleSprayCharges` (852/861) | source-verified | pass — `round(profile.treatmentCostCentsPerAcre * acres)`; fusarium = 2400; charged by the Night spray settlement, not from the caller |
| Booking affordability gate | `tools/registry-work-orders.ts:2374–2395` | source-verified | pass — `INSUFFICIENT_FUNDS` with `requiredCents`, `cashCents`, `availableCreditCents`, `enablingTool:'borrow_operating_line'` before the order is created |
| Caller-supplied efficacy/cost rejected | `registry-work-orders.ts#createSprayWorkOrder` (2001), provider schema | source-verified | pass — no `efficacy`, `costCentsPerAcre` or profile id arg is admitted; `spray_field` schema requires `field_id`, `product_id`, `rate_l_ac`; extra keys fail `validateToolArgs` |
| Label rate cap | `field-work.ts:398–409` + `application-constraints.ts#labelRateExceeded` | source-verified | pass — `LABEL_RATE_EXCEEDED` above `maxRateLPerAcre` |
| Label / PHI / REI / buffer | `work-order-label-checks.ts` → `application-constraints.ts#checkApplicationLabel` | source-verified | pass — `fungicide-generic` has `phiDays:14`, `bufferM:10`, `maxWindMs:6.0`, `stageCutoffStage:'grain_fill'`, `annualMaxRateLPerAcre:2.0`; legal-mirror codes (PHI/REI/plant-back/setback) refuse at booking |
| Duplicate spray | `application-constraints.ts#DUPLICATE_SPRAY` (1157) + `duplicateSprayForField` | source-verified | pass — same product within 7 days refused with `DUPLICATE_SPRAY` |
| Stage at application recorded from state | `registry-work-orders.ts:2001–2062` | source-verified | pass — caller `growthStageAtApplication` must equal the stand stage; the state stage is stamped |
| Calibration gate | `work-order-label-checks.ts` / `application-constraints.ts` | source-verified | pass — calibration/expired-stock flags are derived from state; `expiredStockOverride` is explicit |
| **Compliance trap:** `fungicide-generic.bloomRestricted: true` | `application-constraints.ts:769`, `work-order-label-checks.ts:181` | source-verified | **finding F-05** — `bloomActive` is true exactly at `stage==='flowering'`; on a farm with an apiary this flags the one effective head-blight window as `POLLINATOR` (violation/efficacy cut in standard; refused in strict) |

## Operational trace

- **Public tool/action + schema:** `spray_field` (`field_work`, action `spray`, phase `M/A/E`); required alternatives `[field_id|fieldId]`, `[product_id|productId]`, `[rate_l_ac|rateLPerAc]`; optional aliases (`rateLPerAc`, `strict`, `strictLabelMode`, `tankMixIds`, `nozzleId`, …) via `normalizeToolArgKeys`.
- **Registration / availability:** `TOOL_REGISTRY` order 15; `isAgentAdmitted` true; phase `M/A/E`; no state predicate — a `spray_field` call is available when the phase allows.
- **Handler:** `field-work.ts:348` → `sprayThresholdBlock` → `createSprayWorkOrder` → `withRecordedSprayMode`.
- **Engine mutation:** creates a `WorkOrderState` (`kind:'spray_field'`, product, rate, stage, mode of action); the spray charge is booked on completion by `agronomy.ts#settleSprayCharges` (2,400¢ × acres for fusarium).
- **Scheduler / Night caller:** `scheduler` completion + agronomy Night `settleSprayCharges`; type gate `settledPestProfileId` stamps the profile on Night.
- **Persisted state / invariants:** `state.workOrders`, `field.cropQuality.settledPestProfileId`, `state.finance.cashCents` / ledger entries; `assertStateInvariants`.
- **Observation / alert:** `spray_field` returns the created order / `QUEUED` with `requiredCents`; `get_spray_stop_status` reads the label gate; alert `crop:infection` tells the agent to call it.
- **Ledger / NAV / scoring:** `pestTreatmentChargeCents` posts operating expense via the ledger (2,400¢/acre); reduces cash and NAV.
- **Exact source symbol:** `src/farmbench/engine/pests.ts#economicThresholdPressure`, `#pestTreatmentDecision`, `#pestTreatmentChargeCents`; `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`.
- **Evidence class:** `source-verified`.

## Caller-forged economics

`spray_field`'s schema admits no cost, efficacy, threshold or profile id. A caller cannot set a cheaper treatment or a higher efficacy; cost and efficacy always come from `PEST_PROFILES['fusarium_head_blight']`. This part of the gate is correct.
