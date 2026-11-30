# Gate 2 — Immediate and stateful

The first material effect changes persisted machine condition/fuel/out-of-service, herd health/SCC, ration, tank temperature, milk grade/quantity, inventory or liability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Wrong/contaminated ration fed via ration path | `src/farmbench/engine/livestock-ration.ts#assessFeedHazard` |
| Registration/availability | Hazard codes and feeder checks gate the ration | `src/farmbench/engine/livestock-ration.ts#feedHazardFromCatalog` |
| Handler | Ration status and bunk/sorting effects mutate intake | `src/farmbench/engine/livestock-ration.ts#herdRationStatus` |
| Engine mutation | Milk block derives grade/SCC/temperature outcome | `src/farmbench/engine/dairy-operations.ts#milkAndBlock` |
| Scheduler/Night caller | Dairy tank tick mutates temperature and spoilage share | `src/farmbench/engine/dairy-operations.ts#dairyTankTick` |
| Persisted state | Cooler capacity and serviceability persist per herd | `src/farmbench/engine/dairy-operations.ts#bulkTankServiceable` |
| Observation/alert | Health alerts disclose affected herd and severity | `src/farmbench/engine/herd-health-programme.ts#herdHealthAlerts` |
| Recovery | Health-task outcomes recorded with bounded effect | `src/farmbench/engine/herd-health-programme.ts#recordHealthTaskOutcome` |
| Buyer/disposal | Grade and SCC discount derive from persisted state | `src/farmbench/engine/dairy-operations.ts#milkGrade` |
| Ledger/NAV settlement | Settlement multiplier values milk in integer cents | `src/farmbench/engine/dairy-operations.ts#milkSettlementValueCents` |

Verdict: Pass
Evidence class: source-verified
