# Stage 10 — Failure modes and recovery

**Result: fully functional.** Evidence class: **source-verified** (static; no
runtime probe).

## Evidence matrix

| Gate | Evidence | Class | Pass |
|---|---|---|---|
| Exposed | Rejection codes are registered in `tools/tool-codes.ts` (`DUPLICATE_SPRAY:219,741`, `LABEL_VIOLATION:301`, `SCOUT_REQUIRED`, `CALIBRATION_*`, `ENABLING_TOOL_REQUIRED`, `WORK_WINDOW_CLOSED`, `INSUFFICIENT_CASH`, `UNKNOWN_ID`, `VALIDATION_ERROR`). | source-verified | yes |
| Reachable | Each refusal has a registered enabling tool (`scout_field`, `order_input`, `spray_field`, `repair_machine`, `manage_work_windows`, `calibrate_equipment`). | source-verified | yes |
| Executed | Dispatcher applies guards in fixed order (`tools.md#Dispatcher sessions`); handlers return specific codes without committing state. | source-verified | yes |
| Effective | No rejection mints cash, inventory or a lot: handlers return the original `state` on refusal (e.g. `registry-work-orders.ts:1961,1968,1974,2010,2030,2048,2166,2185,2221,2243`). | source-verified | yes |
| Observable/recoverable | `enablingTool` / `enablingTools` / `reason` are populated; `WORK_WINDOW_CLOSED` and `paused_operator` alerts name recovery tools. | source-verified | yes |
| Settled/durable | Idempotency key in `invokeTool` (callId + content hash of tool/args/phase/round) prevents replay; no partial posting. | source-verified | yes |
| Repeatable/economical | Rejection paths are pure returns; retry after fixing the precondition works. | source-verified | yes |

## Failure-mode enumeration (source-verified)

| Scenario | Specific refusal | Recovery |
|---|---|---|
| Out-of-stage pest / no crop | `NO_CROP` (`field-work.ts:731-737`), `VALIDATION_ERROR` when caller `growthStageAtApplication` ≠ stand stage (`registry-work-orders.ts:1999-2020`); `profileForCropState` zeroes pressure outside `susceptibleStages` (`pests.ts:550-556`, `agronomy.ts:974-984`). | Plant/reach a susceptible stage, re-scout, then spray. |
| Insufficient cash | `INSUFFICIENT_CASH` at charge/activation; `QUEUED`/`INSUFFICIENT_INVENTORY` at booking (`registry-work-orders.ts:2165-2179`) with `enablingTool:'order_input'`. | `order_input`, borrow, or `activate_work_order`. |
| Blocked label / PHI / REI / buffer / zone | `LABEL_VIOLATION` with `blocks[]` (`registry-work-orders.ts:2221,2243`) from `checkZoneSprayBlocks`/`checkStandardSprayBlocks`; strict ticket `INCOMPLETE_TICKET` (`:2098-2110`); `CROP_UNLABELED`/`CROP_STAGE_LADDER` via `get_crop_protection_label`. | Wait out the stamp, fix ticket, or rebook. |
| Weather-washed spray | Work-window gate `WORK_WINDOW_CLOSED`; rainfast/inversion are strict-mode label blocks (`tool-domains#Work-order tools`); drift/over-apply reduces efficacy at settlement (`crop-operations.ts:878-909`). | `manage_work_windows` / repair / re-spray after window opens. |
| Untreated outbreak | `pestObservationAlerts` threshold alert (`pests.ts:791-797`) and `pestForecastAlerts` (`observe-alerts.ts:2204-2209`); loss persists via `diseaseFactor` (stage 6). | `scout_field` → `spray_field`. |
| Caller-forged efficacy/cost | Live charge uses `pestTreatmentChargeCents(profile, acres)` (3,000¢/acre) and settlement uses `profile.treatmentEfficacy` (0.65); `pestTreatmentDecision` overrides are never passed by a handler. Caller price keys are filtered/echoed by the ignored-arg policy. | No state change; safe to retry with valid args. |
| Duplicate treatment | `DUPLICATE_SPRAY` (`field-work.ts:442-451`, `duplicateSprayForField`, `DUPLICATE_SPRAY_WINDOW_DAYS=7`, `application-constraints.ts:1140`) and idempotent id keys. | Wait past the window or cancel/activate the existing order. |
| Extreme same-mode resistance | `sprayResistanceDecision` blocks at ≥0.9 (`field-work-resistance.ts:25,31-34`). | Rotate mode / mechanical weed pass. |

## Complete trace

- **Public tool / action / schema:** `spray_field`, `scout_field`, `order_input`,
  `activate_work_order`, `repair_machine`, `manage_work_windows`,
  `calibrate_equipment`; all registered and provider-visible.
- **Registration / availability predicate:** central dispatcher guard chain;
  phase locks report `lockedUntilPhase`; three-strike lock on identical failing
  calls (`tools.md#Dispatcher sessions`).
- **Handler / engine mutation:** handlers return the original state plus a
  coded result on refusal; no ledger/inventory/lot write occurs.
- **Scheduler / Night caller:** an order that cannot bind stays a proposal with
  `activate_work_order` (`registry-work-orders.ts#maybeActivateCropWorkOrder`).
- **Persisted state / invariants:** unchanged on refusal; `assertSummaryInvariants`
  still runs each tick.
- **Observation / alert:** enabling tools and reason codes are published in both
  tool results and observation alerts.
- **Ledger / NAV settlement:** no posting on any rejection path; no cash mint.
- **Exact source symbols:** `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`,
  `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`,
  `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`,
  `src/farmbench/runner/dispatcher.ts#invokeToolCore`.
- **Evidence class:** source-verified (static; runtime behavior not re-probed).
