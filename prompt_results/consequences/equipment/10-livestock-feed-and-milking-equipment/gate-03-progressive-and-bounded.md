# Gate 3 — Progressive and bounded

Health/SCC, spoilage, temperature, wear, breakdown hazard and debt worsen with elapsed time under explicit clamps and integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Repeated missed milkings compound the yield factor | `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor` |
| Registration/availability | SCC thresholds bound mastitis/grade progression | `src/farmbench/engine/dairy-operations.ts#mastitisSccUplift` |
| Handler | Next-tick temperature bounded by cooler capacity | `src/farmbench/engine/dairy-operations.ts#nextTankTempC` |
| Engine mutation | Spoilage share grows as cooling fails | `src/farmbench/engine/dairy-operations.ts#milkSpoilageShare` |
| Scheduler/Night caller | Dump share snaps to disposal at the notice threshold | `src/farmbench/engine/dairy-operations.ts#tankDumpShare` |
| Persisted state | Ration-switch and sorting penalties bounded | `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` |
| Observation/alert | SCC discount factor bounded per grade | `src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor` |
| Recovery | Serviced cooler capacity restores bounded cooling | `src/farmbench/engine/dairy-operations.ts#servicedCoolerCapacityCPerTick` |
| Buyer/disposal | Dumped-milk loss computed in integer cents | `src/farmbench/engine/dairy-operations.ts#dumpedMilkLossCents` |
| Ledger/NAV settlement | No instant reset; invariants asserted per tick | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Pass
Evidence class: source-verified
