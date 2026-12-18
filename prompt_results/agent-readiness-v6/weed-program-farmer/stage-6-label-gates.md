# Stage 6 — Label gates

**Verdict: Partially functional** (booking, activation, harvest/re-entry gates and
override consequences are source-verified; runtime not re-probed).

Spray booking runs a chain of state-derived gates: closed work window, drift
risk, fresh scouting, label rate, duplicate product, changeover, zone/whole-field
legal cuts (PHI/REI/plant-back/buffer) and non-blocking violation recording with
warnings. Activation re-checks legal context and applies a supervisor REI
override with a priced exposure illness, violation and notice. The strict-label
option converts pollinator/max-rate/RUP/wind/rainfast/inversion reasons into
hard `LABEL_VIOLATION` refusals.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| `createSprayWorkOrder` validates product category/unit, positive rate and current stand stage; refuses incompatible mode changeover unless `uncleanOverride` | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` lines 1952–2035 | source-verified |
| Zone and whole-field sprays use the same legal-mirror cuts; blocks return `LABEL_VIOLATION` with reasons | `src/farmbench/tools/registry-work-orders.ts` lines 2204–2252; `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` | source-verified |
| `applySprayLabelChecks` calls `checkApplicationLabel`, scans all violation reasons and records priced violations; strict policy is separate | `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` (lines 64–190); `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `#applicationViolationReasons` | source-verified |
| `CROP_PROTECTION_LABELS`, stage ladder, drift wind/buffer and REI helpers are engine authorities, not agent tools | `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS`, `#CROP_STAGE_LADDER`, `#stageAllowed`, `#DRIFT_MIN_WIND_MPH`, `#bufferMet`, `#reiUntilTickFromHours` | source-verified |
| `spray_field` hard-refuses a rate above the catalog label and a repeated same-product pass | `src/farmbench/tools/registry/field-work.ts` lines 422–460; `#labelRateExceeded`, `#duplicateSprayForField` | source-verified |
| Strict label mode hard-blocks the published reasons before any chemical is consumed | `src/farmbench/tools/registry/field-work.ts#spray_field` description; `src/farmbench/tools/registry-work-orders.ts` lines 2082–2110; `src/farmbench/engine/observe.ts#buildObservation` publishes `strict: true` | source-verified |
| `activate_work_order` re-checks legal cuts and applies `reiOverrideConsequence`: logged supervisor id required, worker fatigue +15, morale −10, 2-day minor injury, violation and `REI_OVERRIDE_ILLNESS` notice | `src/farmbench/tools/registry-work-order-activation.ts` lines 729–828; `src/farmbench/engine/application-constraints.ts#reiOverrideConsequence`; `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome` | source-verified |
| `REI_OVERRIDE_MODES` admits only `blocked`/`supervisor_override`, so a bare boolean cannot clear re-entry | `src/farmbench/engine/state/foundation-seams.ts#REI_OVERRIDE_MODES` | source-verified |
| PHI/plant-back/carryover wait reaches `plant_field` and `harvest_field`; frost harvest requires explicit override | `src/farmbench/tools/registry/field-work.ts` lines 320–361; `src/farmbench/engine/application-constraints.ts#carryoverPlantBackMet`; `src/farmbench/engine/weather.ts#frostHarvestGate` | source-verified |
| Rejections are non-destructive and name enabling tools; `dispatcher` commits state only after validation/idempotency | `src/farmbench/runner/dispatcher.ts#invokeToolCore`, `#invokeTool`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | source-verified |

## Complete trace

| Trace field | Result |
| --- | --- |
| Public tool / exact schema | `spray_field` (see stage 3 keys) plus `strict`/`strictLabelMode`, `bufferM`, `stopRule`, `expiredStockOverride`, `tankMixIds`; `activate_work_order` plus `reiAcknowledgedBy`, `supervisorOverride`, `reiOverride`; `harvest_field` with frost override; `plant_field` with `carryover` wait derived from state. |
| Registration / availability predicate | `spray_field` order 15 / `activate_work_order` order 12 / `plant_field` order 11 / `harvest_field` order 18, phase `M/A/E` or `'*'`; all provider-visible. |
| Handler | `fieldWorkToolEntries#spray_field.invoke` → `createSprayWorkOrder` → `applySprayLabelChecks` / legal blocks; activation gate at `activateOperationWorkOrder`. |
| Engine mutation | Booking reserves inventory and records violations; override mutates worker fatigue/morale/injury, field `rei.override` and notices; no mutation on a hard block. |
| Scheduler / Night caller | Night inspection lottery prices recorded violations; completion applies REI/plant-back stamps; dispatcher owns phase clocks. |
| Persisted state / invariants | `field.rei`, `field.sprayRateByProduct`, `field.plantBackUntilDay`, work-order effect data; `assertFieldChemicalState` and foundation REI shape checks. |
| Observation / alert | `strict` spray-label readout, violation notices, `REI_OVERRIDE_ILLNESS`, enabling-tool normalized alerts. |
| Ledger / NAV settlement | Violations/override consequences price labour/health and compliance; chemicals post at completion; no caller can waive a persisted stamp. |
| Exact source symbol | `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`; `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `#reiOverrideConsequence`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` |
| Evidence class | source-verified; runtime not re-probed |

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | All label-relevant arguments are in closed provider schemas; no placeholder shadow. |
| Reachable | Pass | Gates are state-derived; recovery tools (`order_input`, `manage_sprayer clean`, `get_crop_guide`, `scout_field`) are registered. |
| Executed | Pass (static) | Each gate has a live booking/activation caller; runtime not re-probed. |
| Effective | Pass | Refusals stop inventory consumption; overrides book real worker harm and compliance records. |
| Observable and recoverable | Pass (static) | Specific codes/reasons and enabling tools; strict vs standard distinction published. |
| Settled and durable | Pass (static) | State stamps persist and settle through completion; dispatcher idempotency prevents replay duplicates. |
| Repeatable and economical | Pass (technical) | Deterministic; profitability unverified. |

## Stage findings

No stage-specific defect found. Cross-stage note: a hard label block is
non-destructive, but the scouting precondition that precedes it can be missed by
a free walk (M-41-2).
