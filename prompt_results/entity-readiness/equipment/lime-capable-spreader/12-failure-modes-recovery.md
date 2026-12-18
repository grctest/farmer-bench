# Stage 12 — Failure modes and recovery

**Stage verdict: Fully functional.** Evidence: source-verified. No runtime probe.

Each forced guard has a specific, registered, non-destructive code with an enabling tool: late lead (`LEAD_TIME_EXCEEDS_HORIZON`), no kit (`LIME_SPREADER_REQUIRED`), no lime (`INSUFFICIENT_INVENTORY`), mud/frost/lightning (`WORK_WINDOW_*`/`TRAFFICABILITY`), unqualified/exhausted operator (`NO_OPERATOR`/`OPERATOR_EXHAUSTED`/`NOT_CERTIFIED`), dry tank (`FUEL_RESERVE_INSUFFICIENT`/`FUEL_RESERVE_LOW`), grounded/overdue/undelivered machine (`MACHINE_OUT_OF_SERVICE`/`DUE_SERVICE`/`MACHINE_NOT_DELIVERED`), cold start (`MACHINE_COLD_EXPOSURE`, `lay_up_machine`), rejected quote (`INSUFFICIENT_CASH`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`) and sale (`LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE`). Invariants run on all post-invoke state; no cash mint, asset duplication, half-applied lime or stranded charged order was found in source.

## Evidence matrix

| Gate | Verdict | Primary source symbol | Evidence class | Note |
|---|---|---|---|---|
| Exposed | Pass | `tools/tool-codes.ts#TOOL_RESULT_CODES`/`#CANONICAL_TOOL_ERROR_CODES`/`#DOMAIN_REJECTION_CODES` | source-verified | All emitted literals registered; refusals classified `rejected`, not `HARNESS_ERROR`. |
| Reachable | Pass | handler refusal branches (Stage 2–11) | source-verified | State unchanged on rejection; enabling tool supplied. |
| Executed | Pass | `runner/dispatcher.ts#invokeToolCore` | source-verified | Validation/normalization/idempotency before invoke; three-strike call lock. |
| Effective | Pass | `assertStateInvariants` at dispatcher line 1620 | source-verified | Post-invoke state validated; invariant violation rejects the call. |
| Observable/recoverable | Pass | `observe-alerts.ts` enabling-tool map (4408–4437), `withActivationView` | source-verified | `activate_work_order`, `repair_machine`, `refuel`, `lay_up_machine`, `get_soil_status`, etc. |
| Settled/durable | Pass | `invokeBatch` per-call atomicity (CHANGELOG line 35), no batch rollback | source-verified | One rejection does not discard others; no half-apply. |
| Repeatable/economical | Pass (technical) | idempotency key + replay markers | source-verified | Retries safe; economics not claimed. |

## Complete trace

- **Public tool/action + exact schema.** All guards are reachable through the documented tools (`buy_machine`, `lease_machine`, `apply_lime`, `activate_work_order`, `repair_machine`, `lay_up_machine`, `draw_machine_from_layup`, `sell_machine`, `relist_machine_auction`, `schedule_maintenance`, `refuel`, `get_observation`).
- **Registration and availability.** `tool-codes.ts` registers `LIME_SPREADER_REQUIRED` (312), `LIME_AGRONOMIC_WINDOW_CLOSED` (670/909), `INSUFFICIENT_INVENTORY` (264), `LEAD_TIME_EXCEEDS_HORIZON` (302), `MACHINE_NOT_DELIVERED` (320), `NO_OPERATOR` (352), `NO_COVERED_STORAGE` (617), `SHED_FAILED` (630), etc.; `toolStatusForCode` maps them to `rejected`.
- **Handler.** Representative non-destructive branches: `buy_machine` late lead (970–985) and insufficient cash (1146–1156) return `{state, code, data}`; `createLimeWorkOrder` inventory/spreader/pH checks return the original state; `activateOperationWorkOrder` line 173–226 and 273–316 refusals; `repair_machine` insufficient cash (342–351); `lay_up_machine` codes (1568–1627); `sell_machine` leased/lien/in-use (1478–1519).
- **Engine mutation.** `applyLimeWorkOrder` throws if inventory short (734–738) rather than half-applying; `applyCropWorkOrderCompletion` catch in scheduler fails settlement safely (2697–2704); queued orders carry `queuedReason` and actionable `enablingTool`.
- **Scheduler/Night caller.** `pauseWorkOrder` + `autoResumeDecision` for operator/weather/fuel pauses; `MACHINE_BREAKDOWN` alert names both `repair_machine` and `activate_work_order`; `FUEL_RESERVE_LOW` names `refuel`; over-21-day paused orders auto-cancel; repair completion resumes only the persisted `repairResumeWorkOrderIds`.
- **Persisted state and invariants.** `session.idempotency`, `callIdFingerprints`, replay markers in `programsState.applications`, ledger once-keys; `assertStateInvariants` + `assertNoCatalogReferences` post-invoke.
- **Observation/alert.** `get_observation` alerts/deadlines carry `enablingTool`; phase-lock rejections report `lockedUntilPhase`; `withActivationView` annotates proposals with `workOrderStatus` and enabling tool.
- **Ledger/NAV settlement.** Rejections produce no ledger posting; successful retries post once via once-keys/replay markers; idempotent replay returns the stored machine without re-debiting cash.
- **Exact source symbols.** `src/farmbench/tools/tool-codes.ts`; `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1084+, 1346–1381, 1618–1639); `src/farmbench/engine/observe-alerts.ts` (4408–4437); `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`; `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder` (734–738).
- **Evidence class.** source-verified; no runtime probe.

## Findings / resolved

- No open finding unique to this stage. Note that LIME-02's "warning not gate" is a design choice documented in `lat.md/machinery-labor.md` line 67, not a guard failure; LM-BIND-LIME queues a non-destructive but mislabelled order (Stage 3).

Back to the [pack index](README.md).
