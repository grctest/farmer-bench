# Gate 2 — Immediate and stateful

The first effect changes persisted condition, hours, debt, fuel, out-of-service or work-order state. Evidence class: **source-verified**.

## Trace tuples

### M-BREAK breakdown during an active order

| Field | Value |
|---|---|
| Public tool | implicit during `activate_work_order`/dispatch |
| Handler | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` run pass |
| Engine mutation | `applyMachineWear` (condition, engineHours, mudWorkHours), `outOfService: true`, `readyTick = readyTickAfterDays(ticks, condition < 20 ? 5 : 2)`, `partsStatus`, `workshopJobId` |
| Scheduler caller | same system maps `broken` units to `pauseWorkOrder(order,'operator','machine breakdown',...)` and fire to `machine fire — out of service` |
| Persisted state | machine condition/hours/outOfService/readyTick; order status `paused_operator` |
| Observation / alert | `MACHINE_GROUNDED`, `IMPLEMENT_STRUCTURAL_BREAK` notices; shop alerts; repair enabling tool |
| Recovery | `repair_machine` or `manage_shop` job, then `activate_work_order` |
| Buyer / disposal gate | `machineCapabilityVerdict` refuses `MACHINE_OUT_OF_SERVICE`, `DUE_SERVICE`, `MACHINE_LAID_UP` |
| Ledger / NAV | wear lowers `resaleValueCents` through `withRecomputedResale`; no posting at breakdown itself |
| Exact symbol | `machinery-system.ts:439-518, 539-610`; `machinery.ts#machineBreakdownProbability` |

Both halves of a tractor/implement pair gate the order (`brokenUnit` checks `order.machineId` and the working implement), and a header has its own hazard.

### M-DEBT deferred upkeep

| Field | Value |
|---|---|
| Night caller | finance Night → `applyUpkeepDeferredAccrual` |
| Engine mutation | `programsState.funds[upkeep_accrual_tick:<year>:<day>:<phase>] = 1`, `funds[upkeep_accrual_total:<year>] += accrual`, posting `repairs` debit / `cash` credit |
| Persisted state | funds markers + ledger posting |
| Observation | `UPKEEP_DEBT_ACCRUAL` notice |
| Recovery | complete or defer upkeep items (`complete_upkeep_item`, `defer_upkeep_item`) |
| Gate | yearly cumulative cap `upkeepDeferredAccrualAnnualCapCents(totalPoints)` |
| Exact symbol | `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` |

### M-DOWN repair downtime

| Field | Value |
|---|---|
| Public tool | `repair_machine` (`machineId`, `conditionGain`, `vendor`, `workerId`, `express`) |
| Handler | `src/farmbench/tools/registry/machinery-repair.ts` order 46 |
| Engine mutation | condition gain, `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`, `repairResumeWorkOrderIds`, parts consumed for yard |
| Night caller | `completeReadyRepairs` clears `outOfService` at `readyTick` and resumes exactly the persisted order ids once |
| Persisted state | all of the above on the machine |
| Observation | `REPAIR_COMPLETED` notice, shop ready alert |
| Recovery | wait for ready tick, or express |
| Ledger | `repairs` debit = parts + labour; `cash` credit labour; `inventory` credit parts |
| Exact symbol | `machinery-repair.ts:90-439`; `machinery.ts#machineRepairQuote` |

### M-CAP capacity loss

| Field | Value |
|---|---|
| Handler | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Mutation | a machine that is out-of-service/grounded/laid-up/undelivered is excluded from serviceable machines, lowering `phaseCapacity` slots |
| Persisted state | read-only derivation from machine and labour state |
| Observation | `get_action_capacity` / capacity truth view |
| Exact symbol | `capacityResourcesForState`, `DEFAULT_CAPACITY_RESOURCES` (floor only) |

## Verdict

Gate 2 passes: every trigger changes persisted state that a named gate reads, and each recovery is a registered tool.
