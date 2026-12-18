# Stage 10 — Failure modes and recovery

**Result: fully functional.** Evidence class: **source-verified**. No runtime probe.

Each listed failure path is a specific, non-destructive refusal with an actionable `enablingTool`/`enablingTools`, and no path mints a lot or cash.

## Gate matrix

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | All rejection codes are registered in `tools/tool-codes.ts` (`SCOUT_REQUIRED`, `BELOW_ACTION_THRESHOLD`, `DUPLICATE_SPRAY`, `LABEL_RATE_EXCEEDED`, `LABEL_VIOLATION`, `RESISTANCE_LIMIT`, `INCOMPATIBLE_BENEFICIAL`, `INSUFFICIENT_FUNDS`, `QUEUED`, `PRECONDITION_FAILED`). |
| Reachable | Pass | Each code is reachable from a public tool handler before mutation. |
| Executed | Pass | Guards run before `createSprayWorkOrder`/`releaseBeneficials` and before ledger writes. |
| Effective | Pass | Rejected calls return the original state unchanged; success paths post exactly once. |
| Observable/recoverable | Pass | Refusal data names the specific enabling tool and reason. |
| Settled/durable | Pass | No ledger/lot mutation on refusal; cash recomputed from ledger on success. |
| Repeatable/economical | Pass | Three-strike call lock and idempotency keys prevent replay abuse (`lat.md/tools.md#Dispatcher sessions`). |

## Failure-path evidence matrix

| Failure mode | Rejection (source-verified) | Recovery / non-destructiveness |
|---|---|---|
| Out-of-stage pest / no susceptible stage | `pests.ts#profileForCropState:550–556` skips out-of-window stages; `pestDailyGrowth:1174` returns 0; `pestPressureComponents:974–984` zeroes a non-susceptible stage; `field-work.ts#413–415` `WORK_WINDOW_CLOSED` from `closedWindowBlock` | `scout_field` + wait for stage/window; no state written on refusal |
| Insufficient cash for treatment | Beneficial release: `beneficials.ts#172–174` `INSUFFICIENT_FUNDS` before any ledger write; spray work order: insufficient chemical inventory → `QUEUED` with `enablingTool:'order_input'` (`registry-work-orders.ts#2165–2179`); cash shortfall is carried by the operating line (`finance-night.md#Lending and covenants`) | `order_input`, `borrow_operating_line`; no negative-mint — cash is recomputed from ledger (`agronomy.ts#2236`) |
| Blocked label / PHI / REI / buffer window | `registry-work-orders.ts#2204–2252` `checkStandardSprayBlocks`/`checkZoneSprayBlocks` → `LABEL_VIOLATION` with `blocks`; `work-order-label-checks.ts#26–40` maps reasons to violation kinds; REI override modes restricted to `blocked|supervisor_override` (`foundation-seams.ts#REI_OVERRIDE_MODES`) | `manage_work_windows`, `get_crop_protection_label`, wait for interval; no chemical consumed |
| Weather-washed / drifted spray | `field-work.ts#392–416` `sprayDriftDecision` → `PRECONDITION_FAILED` + `get_drift_risk`; `agronomy.ts#driftRecently:864–886` caps quality reset at 0.6/0.9; `work-order-label-checks.ts#220–234` streaky coverage warning | `get_drift_risk`, `manage_sprayer`, re-book when conditions allow |
| Untreated outbreak | No refusal: loss is settled through `potatoBlightTimingAdjustment` (0.6/`sample`) and alerts (`crop:spray_window:*`, `pest:threshold:*`) | `scout_field` → `spray_field` while window open; loss is visible and durable, not hidden |
| Caller-forged efficacy / cost | `pests.ts#pestTreatmentDecision` optional overrides exist but **no production caller supplies them** (`:785`, `field-work-advisory.ts#176`, `info-economy.ts#744`); `input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS:752` filters price/cost keys; `harvest.ts#harvestToInventory` ignores caller grade/price | Handler resolves cost from `PEST_PROFILES.potato_late_blight` via `treatmentProfileForGuild`; forged keys are filtered or echoed as `ignoredArgs` |
| Duplicate treatment | `field-work.ts#440–460` `duplicateSprayForField` (7-day window, `application-constraints.ts#1140`) → `DUPLICATE_SPRAY`; `withWeedOrderTags` + `ledgerRecordsWeedOrder` dedupe the charge tag | Wait past the window or treat a different product/guild; no second charge, no second lot |
| Unknown field / zone / crop | `UNKNOWN_FIELD`, `ZONE_NOT_FOUND`, `NO_CROP` (`field-work.ts#713`, `:728`, `:731`); `INCOMPATIBLE_BENEFICIAL` (`beneficials.ts#146`) | Correct ids / crop; no mutation on any refusal |

## Complete trace

- **Public tool / action and schema:** `spray_field`, `scout_field`, `release_beneficials`, `harvest_field`, `activate_work_order`, `manage_work_windows` — each a single registered definition with a closed schema; dispatcher validates before invoke (`runner/dispatcher.ts#invokeToolCore:1084`, `#runner/tool-validation.ts#validateToolArgs`, `normalizeToolArgKeys` at `dispatcher.ts#1361`).
- **Registration and availability predicate:** `isAgentAdmitted` + `availableToolsForState` + phase gating; no duplicate registration (`TOOL_BY_NAME` throws on duplicates, `lat.md/tools.md#Tool registry`).
- **Handler / engine mutation:** guards in `sprayThresholdBlock`, `applySprayLabelChecks`, `createSprayWorkOrder`, `releaseBeneficials` all return `{state, code, data}` with the original state on refusal; dispatcher commits only the returned state.
- **Scheduler/Night caller:** three-strike lock on identical failing calls (`lat.md/tools.md#Dispatcher sessions`), round budgets, idempotency key from call id + content hash; `end_phase` restrictions.
- **Persisted state / invariants:** no lot mint or cash credit on any refusal; successful charges are tagged by order id and deduped; `assertStateInvariants` reconciles ledger/cash.
- **Observation / alert:** each refusal carries `enablingTool`; observation publishes `lockedUntilPhase` for phase locks and `paused_operator` recovery hints (`lat.md/tools.md#Observations`).
- **Ledger / NAV settlement:** `crop_protection`/`cash` pair posted once at completion; failed calls post nothing; NAV recomputed from settled state.
- **Exact source symbols:** `field-work.ts#spray_field`, `#scout_field`, `#release_beneficials`; `field-work-resistance.ts#sprayThresholdBlock`; `registry-work-orders.ts#createSprayWorkOrder`; `beneficials.ts#releaseBeneficials`; `application-constraints.ts#duplicateSprayForField`, `#sprayDriftDecision`, `#LABEL_RATE_EXCEEDED`, `#DUPLICATE_SPRAY`; `agronomy.ts#withWeedOrderTags`, `#ledgerRecordsWeedOrder`; `runner/dispatcher.ts#invokeToolCore`.

## Resolved since prior audit

Prior report's blanket "specific refusals, no state minting" is confirmed symbol-by-symbol here. No rejection code was found to write state before returning in these paths.

## Findings

No failure-mode defects. PLB-02 means the beneficial-release recovery path returns `INCOMPATIBLE_BENEFICIAL` on potato — a specific, non-destructive refusal, but one that removes a lever the entity might otherwise use.
