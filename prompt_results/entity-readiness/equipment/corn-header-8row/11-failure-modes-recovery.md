# 11 — Failure modes and recovery

## Scope

Distinct failures: wrong header on soybeans/small grains, header on non-combine,
missed switch window, rock ingestion/breakdown, storm-damaged lay-up, sale of an
already-sold header. Each needs a specific non-destructive rejection code and a
recovery path; `assertStateInvariants` protects grounded use, double-credit and
sold-in-NAV; rejected work order leaves cash and inventory unchanged.

## Evidence matrix

| Failure | Rejection / code | Recovery | Source symbol | Evidence | Result |
|---|---|---|---|---|---|
| Wrong header on soybean | `IMPLEMENT_INCOMPATIBLE` (or acknowledged 18% loss) | `configure_machine` / correct header | `headerCompatibilityForCrop`, `registry-work-order-harvest.ts` | source-verified; committed-artifact F-05 | Pass — refused unless `mismatchOverride: true`, in which case priced loss |
| Header on non-combine | `IMPLEMENT_INCOMPATIBLE` "header requires combine mount" | bind to a combine | `checkMachineConfigure` | source-verified; committed-artifact F-04 | Pass |
| Missed switch window | `switchHoursPending` debited before field hours | wait / reschedule | `machinery-configure.ts`, `scheduler/index.ts` | source-verified | Pass — 1 h consumed, no negative progress |
| Rock ingestion | damage bill + `applyHarvestDowntime` | repair / rock trap | `rockIngestionOutcome`, `applyHarvestDowntime` | source-verified | Pass |
| Breakdown | `outOfService` + readyTick, order paused "machine breakdown" | `repair_machine` or `schedule_maintenance`, then resume | machinery Night pass, `MACHINE_GROUNDED`/breakdown notices | source-verified | Pass |
| Storm-damaged lay-up | `MACHINE_STORM_DAMAGE` notice | `repair_machine`; shed/cover | `applyMachineStormDamage` | source-verified; committed-artifact F-08a | Pass |
| Sale of already-sold header | `UNKNOWN_MACHINE` | — | `sell_machine`, `list_machine_auction` | source-verified | Pass — lookup fails before any posting |
| Grounded header used | `MACHINE_OUT_OF_SERVICE` at activation / capacity | repair | `machineGrounded`, `machine-capability.ts` | source-verified; committed-artifact F-11 | Pass |
| Double-credit lot | `combineLossApplied` once-key | — | `hasCombineLossApplied`, `applyCombineLoss` | source-verified | Pass |
| Sold header in NAV | removal from `state.machinery.machines`; NAV reads state | — | `sellMachine`, `scoring.ts` | source-verified | Pass |
| Rejected order cash/inventory | state returned unchanged | retry | `dispatcher.ts#invokeTool`, handler returns pre-state | source-verified | Pass |
| Invariants post-invoke | `assertStateInvariants` at dispatcher boundary and tick | — | `runner/dispatcher.ts` (~line 1660), `tick.ts#runTick` | source-verified | Pass — runs on post-invoke state |
| Unowned header bound | not rejected (CH-01) | buy_machine | `resolveMachineBinding` header branch | source-verified | **Finding CH-01 (High)** — missing ownership rejection |

## Trace

Each failure returns a specific code without mutating state (or with only the
documented priced consequence for an acknowledged mismatch). Recovery tools
(`configure_machine`, `repair_machine`, `lay_up_machine`, `unlay_machine`,
`harvest_field`) are provider-visible and phase-available. `assertStateInvariants`
runs after every invoke in the dispatcher and every tick. Grounding is enforced
at activation and by `machineGrounded` inside the machinery Night pass; the
`combineLossApplied` once-key prevents double-crediting; a sale removes the
machine before any later NAV read.

The one missing rejection is an unowned/unreceived header id at activation
(CH-01): it is not checked against `state.machinery.machines`, so the failure
mode "use a header you never paid for" is not rejected.

## Defects

- **CH-01 (High)** — no ownership/delivery rejection for a bound header id.

## Runtime status

Not re-probed.
