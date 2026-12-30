# 11. Failure modes and recovery

## Scope

Specific, non-destructive rejection codes and recovery for wrong header,
non-combine mount, missed switch, rock/breakdown, storm lay-up and double sale;
invariants and rollback.

## Evidence matrix

| Failure | Rejection / outcome | Recovery path | Class |
|---|---|---|---|
| Wrong header on wheat/soybean | `headerCompatibilityForCrop` refusal / `IMPLEMENT_INCOMPATIBLE`; explicit `mismatchOverride` prices 18% loss | bind correct header (`configure_machine`) | source-verified |
| Header on non-combine | `checkMachineConfigure` `IMPLEMENT_INCOMPATIBLE` "header requires combine mount" | use combine | source-verified |
| Missed switch window | switch hours added to `switchHoursPending` / operator hours; no silent free swap | schedule / pay hours | source-verified |
| Rock ingestion | `rockIngestionOutcome` unless trap engaged; `applyHarvestDowntime` sets `outOfService`+`readyTick`; `ROCK_INGESTION_DAMAGE_CENTS` | trap, repair, wait | source-verified |
| Breakdown | `breakdownHazard`/`headerBreakageHazard`; out-of-service; repair | `repair_machine` | source-verified |
| Storm-damaged lay-up | `applyMachineStormDamage` loses condition, notice names `repair_machine` | repair or lay up / flood-protect | source-verified |
| Sale of already-sold header | `sell_machine` `UNKNOWN_MACHINE`; auction `UNKNOWN_MACHINE` and closes listing | no-op; listing closed | source-verified |
| Double repair claim | `REPAIR_ALREADY_PENDING` | wait for `readyTick` / next repair | source-verified |
| Grounded header used | `machine-capability.ts` `MACHINE_OUT_OF_SERVICE` when owned fleet record found | `repair_machine` | source-verified (**but skipped when header not owned — GH-03**) |
| Duplicate credit of lost lot | `combineLossApplied` stamp; deterministic `L-<order.id>`; `hasCombineLossApplied` | none needed | source-verified |
| Sold header in NAV | Removed from `machinery.machines`; `scoreFarmRun` sums remaining | none needed | source-verified |
| Rejected work order rollback | Handlers return original `state`; dispatcher commits only the returned state; `assertStateInvariants` after invoke | retry with corrected args | source-verified |

## Full trace

- **Exposed tools:** all mutation tools return `{ state, code, data }`; refusal
  data names the enabling tool (`configure_machine`, `repair_machine`,
  `activate_work_order`, `buy_machine`).
- **Dispatcher:** `invokeTool` → `invokeToolCore` → `validateToolArgs` →
  `handler` → `assertStateInvariants(nextState)` (`dispatcher.ts:1660`).
  No batch transaction across calls, but each call is atomic.
- **Invariants:** `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
  (and `assertSummaryInvariants` in `tick.ts`) check ledger balance, unique
  machine ids, bound machine existence, work-order binding, non-negative
  resale, etc.
- **Observation:** rejection codes/`enablingTool` appear in the next
  observation and previous-batch summary.
- **Evidence class:** source-verified.

## Stage verdict

**Partially functional.** All listed failure modes have explicit codes and
recovery paths, and invariants guard state, but the ownership hole (GH-03)
lets a header be used without an owned record, including the grounded check
being skipped when no fleet record exists.
