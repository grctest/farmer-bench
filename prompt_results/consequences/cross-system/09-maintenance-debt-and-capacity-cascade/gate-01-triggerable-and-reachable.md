# Gate 1 - Triggerable and reachable

**Verdict: PASS**

- Evidence class: source-verified.
- Public repair/service/shop actions: `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `src/farmbench/tools/registry/shop.ts#shopToolEntries`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `src/farmbench/tools/registry/machinery-logistics.ts` (lay-up, fouling cleanout).
- Night upkeep: `src/farmbench/engine/machinery-system.ts#createMachinerySystem`; `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` runs in the finance Night chain (`src/farmbench/engine/finance-system.ts#createFinanceSystem`).
- Admission: `src/farmbench/tools/registry.ts#availableToolsForState`.
- Deferral is reachable by omission: the wear, breakdown and accrual passes run every Night regardless of agent action (`src/farmbench/engine/tick.ts#runTick`).
- No configuration-only helper was counted as recovery.
