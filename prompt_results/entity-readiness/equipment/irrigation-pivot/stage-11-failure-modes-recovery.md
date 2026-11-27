# Stage 11 — Failure modes and recovery

**Stage verdict: Partially functional.** Most rejection codes are specific, non-destructive and name an enabling tool, and dispatcher exception handling prevents harness crashes. Two advertised failure modes are broken: a rejected/over-applied irrigation does not surface a wasted-water record, and the burst-pipe gate can never actually fire because no stamp is written [S].

## Evidence matrix

| Failure | Evidence class | Code / location | Recovery / result |
|---|---|---|---|
| Used purchase | source-verified | `USED_UNAVAILABLE` (`registry/machinery.ts:335-341`, `tool-codes.ts:417`) | Non-destructive; only new path; no enabling tool needed (deliberate constraint) |
| Lease attempt | source-verified | `LEASE_UNAVAILABLE` (`registry/machinery.ts:705-712`, `tool-codes.ts:273`) | Non-destructive; only new path |
| Depleted fuel buffer | source-verified | `fuelBurnAgainstReserve.dry` (`machinery.ts:912-932`); `pauseWorkOrder(...,'machine refuel — tank dry')` (`machinery-system.ts:276-288`) | `refuel`, alert `FUEL_RESERVE_LOW` (`observe-alerts.ts:585,589`) |
| Breakdown | source-verified | `MACHINE_BREAKDOWN` notice → `repair_machine` (`observe-alerts.ts:1499`); `MACHINE_OUT_OF_SERVICE` at activation | `repair_machine` / `schedule_maintenance` |
| Grounded / not delivered | source-verified | `MACHINE_OUT_OF_SERVICE` reason `grounded_until_serviced` (`registry-work-order-activation.ts:116-128`); `MACHINE_NOT_DELIVERED` (`:131-141`) | `schedule_maintenance`, `repair_machine`, wait for lead |
| Saturated field / over-application | source-verified | No rejection; soil clamped to field capacity, full energy charged (`water-rights.ts:1060-1063,1026-1036`) | **Partial (IP-05)** |
| Frozen pipes from missed winterisation | source-verified | `BURST_PIPE` notice + 65,000¢ charge (`agronomy-field-weather.ts:225-240`); `PIPE_BURST_ACTIVE` gate defined but unreachable | **Fail (IP-02)** |
| Cold-start refusal | source-verified | `coldStartFailureRisk` 0.25 / alert `enablingTool:'refuel'` (`observe-alerts.ts:921-930`) | `refuel` with `grade:'winter'` |
| Missing parts | source-verified | `PARTS_UNAVAILABLE` (`machinery-repair.ts:123-132`) | stock `spare-parts` lot |
| Wrong-field binding | source-verified | No code; any delivered machine can activate any field's irrigation order | **Fail (IP-03)** |
| Lien-blocked sale | source-verified | `SALE_REQUIRES_LIEN_RELEASE` + `enablingTool:'release_lien'` (`registry/machinery.ts:530-539`; `machinery-auction.ts:162-173,352-363`) | `release_lien` |
| Rejected irrigation rollback | source-verified | `checkIrrigationFeasibility` failure returns original `state` (`field-work.ts:180-186`); `applyIrrigateCompletion` burst branch adds only a notice (`:922-937`), zero-water branch returns `flagAllocation(state)` (`:975`) | Pass |
| Harness crash safety | source-verified | `invokeToolCore` catches handler throws, classifies `HARNESS_ERROR` without aborting (`dispatcher.ts:1390-1407`); unregistered codes rejected (`:1408-1421`) | Pass |

## Full trace

- **Public tool/action + schema.** `buy_machine`, `lease_machine`, `refuel`, `repair_machine`, `lay_up_machine`, `winterise_irrigation`, `configure_machine`, `sell_machine`, `list/settle/relist_machine_auction`, `irrigate_field`, `repair_burst_pipe`, `get_winterisation_status` — each one registry entry; schemas from `input-schema-fallbacks.json#tools.*` plus `COMMON_TOOL_ARG_KEYS`.
- **Registration/availability.** Unique names (`registry.ts:432-441`); `availableToolsForState` phase/state filters; rejection codes in `tool-codes.ts#TOOL_RESULT_CODES` mapped by `toolStatusForCode` (`registry-types.ts:334`).
- **Handler.** Each rejection returns `{state, code, data}` without mutating state (haystack of handlers above); `applyEffects` only on accepted paths.
- **Engine mutation.** Accepted paths only; `applyIrrigateCompletion` burst/zero-water branches do not post energy or mint an irrigation event.
- **Scheduler/Night caller.** Pause/resume via `pauseWorkOrder` and `maybeActivateCropWorkOrder`; `completeReadyRepairs` returns machines to service.
- **Persisted state + invariants.** Rejections leave `workOrders`, `fields`, `water`, `ledger`, `finance.cashCents` unchanged; `assertStateInvariants` runs next tick (`tick.ts:102-104`).
- **Observation/alert.** `NOTICE_TOOL_BY_CODE` maps `MACHINE_BREAKDOWN` → `repair_machine`, `DUE_SERVICE` → `schedule_maintenance`, `IRRIGATION_POWER_UNAVAILABLE` → `get_power_status` (`observe-alerts.ts:1495-1537`); winterisation and fuel alerts as above.
- **Ledger/NAV settlement.** No posting on rejections; accepted recovery posts through single-writer paths.
- **Exact source symbols.** `tools/tool-codes.ts#TOOL_RESULT_CODES#CANONICAL_TOOL_ERROR_CODES`; `tools/registry-types.ts#toolStatusForCode`; `runner/dispatcher.ts#invokeToolCore`; `engine/water-rights.ts#pipeBurstIrrigationGate#applyIrrigateCompletion#burstPipeOutcome`; `engine/machinery.ts#fuelBurnAgainstReserve#coldStartFailureRisk`; `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`.

## Gate assessment

Exposed Pass · Reachable Pass · Executed Pass · Effective Partial · Observable Partial · Settled Pass · Repeatable Pass.

## Finding links

`IP-02`, `IP-03`, `IP-05`, `IP-06`, `IP-07`. All **source-verified**.
