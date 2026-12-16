# Gate 2 - Immediate and stateful

**Verdict: PASS**

- Evidence class: source-verified.
- Persisted machine state: `condition`, `engineHours`, `odometerKm`, `lastServiceEngineHours`, `resaleValueCents`, `fullConditionValueCents`, `outOfService`/`readyTick`, `layUpYearIndex` (`src/farmbench/engine/state/land-state.ts`).
- Writers: `src/farmbench/engine/machinery.ts#applyMachineWear`, `#withRecomputedResale`, `#repairMachine`; `src/farmbench/engine/shop.ts#completeRepairJob`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`.
- Debt state: `src/farmbench/engine/state/types.ts` upkeep seam; `programsState.funds` accrual markers.
- Scheduler reads: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/work-orders.ts#WorkOrderState`.
- The first effect is a persisted condition/hour/debt/order change, not a notice.
