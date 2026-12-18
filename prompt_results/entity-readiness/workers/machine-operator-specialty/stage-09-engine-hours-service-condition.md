# Stage 9 — Engine hours, service intervals and condition

**Question:** Does every machine operation accrue engine hours, does a 100 h service interval create a real requirement, do condition bands decay through use, does condition <40 ground the machine, does overdue service raise breakdown risk or block binding, are service cost/downtime posted and observable, and can the agent see hours-to-service and condition before committing?

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| Engine hours accrue | `machinery.ts#applyMachineWear` (265) increments `engineHours` and reduces condition; called from `machinery-system.ts:497/518` for worked machines | source-verified |
| 100 h service interval | `machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` (237) = 100; `#machineHoursUntilService` (245) | source-verified |
| Condition bands / decay | `#applyMachineWear` base wear `hours * wearFactor * 0.1`, cold multiplier `COLD_WEAR_MULTIPLIER` 4 (`machinery.ts:167`), condition floored at 0; `#withRecomputedResale` | source-verified |
| Grounding below 40 | `machinery.ts#GROUNDED_CONDITION` (651) = 40, `#machineGrounded` (723), `#machineWorkRateFactor` (379) returns 0 below 40 | source-verified |
| Overdue service blocks binding | `scheduler/machine-capability.ts:246–256` `DUE_SERVICE` with `enablingTool: schedule_maintenance`, enforced at activation and each tick | source-verified |
| Breakdown / repair cost and downtime | `machinery.ts#breakdownHazard` (301), `#machineBreakdownProbability` (317), `#machineRepairQuote`, `#repairQuoteCents`, `#repairDowntimeDays`; `machinery-system.ts` sets `outOfService`/`readyTick` | source-verified |
| Service cost posted once | `ledger.ts#postOnceKeyedLedgerEntry`, `#repairLedgerOnceKey`; `tools/registry/machinery-repair.ts` | source-verified |
| Observable hours-to-service/condition | `tools/registry/machinery.ts` `get_machine_status` publishes `hoursUntilService` (~697), `condition` (~695), `engineHours` (~695); `tools/registry/machinery-logistics.ts:579` | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_machine_status`, `repair_machine`, `schedule_maintenance`, `manage_shop`, work orders.
- **Registration / availability:** machinery tool group orders 43–72.5; repair at 46/46.5; shop group separate.
- **Handler:** `machinery.ts#applyMachineWear`, `#repairMachine`, `#machineServiceOverdue`; `shop.ts#completeRepairJob` resets hour/odometer clocks.
- **Engine mutation:** `machine.engineHours`, `machine.condition`, `resaleValueCents`, `outOfService`, `readyTick`, `ledger`.
- **Scheduler/Night caller:** `createMachinerySystem` nightly fleet pass; `runScheduler` re-checks `machineServiceOverdue` via the capability verdict before progress.
- **Persisted state/invariants:** machine records in `FarmState`; `assertStateInvariants` validates machine install/seam and ledger balance.
- **Observation/alert:** condition alerts from `observe-alerts.ts:1700–1708` naming the 40% grounding threshold; `get_upkeep` publishes service due list.
- **Ledger/NAV:** repair debit `repairs` and labour leg cash once; stable `fullConditionValueCents` basis prevents NAV compounding.
- **Exact source symbols:** `MACHINE_SERVICE_INTERVAL_HOURS`, `applyMachineWear`, `GROUNDED_CONDITION`, `machineGrounded`, `machineWorkRateFactor`, `machineServiceOverdue`, `machineCapabilityVerdict`, `repairMachine`, `machineRepairQuote`.

## Assessment

**Pass.** The full engine-hour/condition/service loop is live, blocks binding when overdue or grounded, posts real cost and downtime, and is observable before a long workday. This stage is source-verified, not runtime-probed.
