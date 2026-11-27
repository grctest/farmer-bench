# Stage 11 — Failure modes and recovery

This stage enumerates the tractor-specific rejection paths (breakdown, empty tank, grounded field, cold start, overdue calibration, missing parts, lien-blocked sale, rejected configure, late 21-day acquisition) and checks that each is specific, non-destructive and leaves an enabling tool. Verdict: **partially functional** — most guards are specific and fail safe; low-fuel/delivery/cold notices are passive and truncation-prone (F07), and the yard skill gate is bypassable (F12).

## Evidence matrix

| Failure | Rejection code / state | Enabling tool | Source symbol | Class | Result |
|---|---|---|---|---|---|
| Breakdown | `MACHINE_OUT_OF_SERVICE`, paused order `machine breakdown`; 2/5-day readyTick | `repair_machine` → `activate_work_order` | `machinery-system.ts:219-290`; `observe-views.ts:2069-2107` | source-verified | Pass |
| Empty tank | `dry` → paused `machine refuel — tank dry`; `FUEL_RESERVE_LOW` notice | notice text says refuel; no mapping/alert branch | `machinery-system.ts:253-288,923-952`; `observe-alerts.ts:1495` | source-verified | **Partial — F07** |
| Grounded field | `field not trafficable` pause unless override; `trafficOverride` priced | `resume_work_order` / `get_field_status` | `scheduler/index.ts:549-565,723-729`; `machinery.ts:95-140` | source-verified | Pass |
| Cold start / gel | `FUEL_GELLING_RISK`, `coldStartRiskPct` 0.25; cold-exposure loss | `refuel` (winter) / `lay_up_machine` in observe alerts | `machinery.ts:997-1028`; `machinery-system.ts:867-916`; `observe-alerts.ts:921-945` | source-verified | **Partial — F07** |
| Overdue calibration | `PLANTER_UNCALIBRATED`/`SPRAYER_UNCALIBRATED`/`TYRES_UNCALIBRATION` notices | no enablingTool mapping | `machinery-system.ts:679-713`; `observe-alerts.ts:1495` | source-verified | **Partial — F03/F07** |
| Missing parts | `PARTS_UNAVAILABLE`; `partsStatus: 'ordered'` 2/5-day delay | `manage_shop`/`order_parts` (shop seam) | `machinery-repair.ts:119-157`; `engine/machinery.ts:539-551` | source-verified | Pass |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` + reason | `release_lien` | `machinery.ts:526-540`; `machinery-auction.ts:158-173` | source-verified | Pass |
| Rejected configure | `IMPLEMENT_INCOMPATIBLE`, `UNKNOWN_IMPLEMENT`, `UNKNOWN_HEADER`, `VALIDATION_ERROR` | none needed (state unchanged) | `machinery-configure.ts:76-86,92-137,154-160` | source-verified | Pass |
| Late 21-day acquisition | `MACHINE_NOT_DELIVERED` with `availableDay`/`availableYearIndex` | wait / buy used / `activate_work_order` later | `registry-work-order-activation.ts:129-141`; `machine-capability.ts:93-104` | source-verified | Pass |
| Rejected order rollback | handler returns original state on any rejection; dispatcher commits `result.state` | — | `dispatcher.ts:1384-1528`; all handlers' rejection arms | source-verified | Pass |

## Full trace

**Public tool/action and exact schema.** All failure paths are reachable through the registered tools traced in stages 1–10. Dispatcher boundary rejects malformed args with `VALIDATION_ERROR` before any handler runs (`dispatcher.ts:1156-1179`); third identical failing calls lock with `LIMIT_REACHED`/`lockedUntilPhase` (`:1137-1152`), so a failing tractor call cannot crash the harness or loop forever.

**Registration/availability predicate.** Rejections are handler-level (no state mutation) rather than tool-hiding, except `hire_contractor` which is hidden when external labor is disabled (`registry.ts:510-512`). No tractor tool is hidden because of breakdown/fuel state, so the agent can always call the recovery tool.

**Handler and engine mutation.** Every rejection arm returns `{state, code, data}` with the original state object (verified in `buy_machine`, `sell_machine`, `repair_machine`, `configure_machine`, `refuel`, `lay_up_machine`, auction tools). `invokeToolCore` commits `result.state` only for `OK`-class results and classifies thrown `ToolInputError` as non-harness `VALIDATION_ERROR` (`dispatcher.ts:1384-1428`; `core/errors.ts#ToolInputError`). No partial mutation is left behind on rejection.

**Scheduler/Night caller.** Breakdown/dry-tank pauses are applied in `createMachinerySystem` (`:262-290`); trafficability pauses in `runScheduler` (`:549-565`). Night `completeReadyRepairs` clears downtime (`:493-533`). `applyDeliveryNotices` announces 21-day arrivals at Night (`:843-860`). Resume conditions are re-validated on `activate_work_order`/resume (`scheduler/carry-over.ts#resumeConditionsMet`).

**Persisted state and invariants.** Pause reasons and dates are stored on work orders; `outOfService`, `readyTick`, `fuelTankL`, `calibrationDays`, `laidUp` persist on machines. Invariants validate unique/bound ids and non-negative values (`state/invariants.ts:789-844,854-980`), so rejected mutations cannot corrupt identity collections.

**Observation/alert.** Specific enabling tools are present for breakdown (`observe-views.ts:2069-2107`), lien (`release_lien` in rejection data), missing parts (shop seam), low fuel (notice text only, F07) and cold start (`observe-alerts.ts:921-945`). Machine notices absent from `NOTICE_TOOL_BY_CODE` are passive and dropped first under truncation (F07).

**Ledger/NAV settlement.** No ledger entries are posted on rejection paths; accepted recovery actions post once as traced in stages 5/7/8/10. Cold-exposure recovery (`lay_up_machine`) posts 8500¢ once (F02 caveat on prior damage).

**Exact source symbols.** `engine/machinery-system.ts#createMachinerySystem#applyFuelReserveNotices#applyFuelColdNotice#applyMachineColdExposure`; `engine/machinery.ts#machineGrounded#coldStartFailureRisk#FUEL_RESERVE_LOW_ALERT_CODE`; `engine/scheduler/index.ts#runScheduler`; `engine/observe-views.ts#workOrderAlerts`; `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`; `runner/dispatcher.ts#invokeToolCore`; `core/errors.ts#classifyToolError`.

**Evidence class.** All source-verified; no runtime probe, so "cannot crash the harness" is a source argument (rejection returns original state; thrown input errors are classified), not a runtime observation.

## Stage verdict

**Partially functional.** Rejection codes are specific, non-destructive and mostly actionable. The low-fuel/cold/calibration notices lack tool mappings and can be truncated (F07/F03), and yard repair's skill gate is bypassable (F12).
