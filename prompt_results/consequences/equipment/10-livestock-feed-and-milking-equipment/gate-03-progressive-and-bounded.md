# Gate 3 — Progressive and bounded (feed/milking)

Health/SCC, spoilage, temperature, wear, breakdown hazard and debt worsen with elapsed time under explicit clamps and integer settlement; no instant reset was found.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated missed milkings; sustained wrong ration; cooling lapse through a hot spell; deferred service | `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor`, `#milkSpoilageShare` |
| Registration/availability predicate | Safe-max temperature `TANK_TEMP_SAFE_MAX_C`; capacity `BULK_TANK_CAPACITY_L` (2000 L); service clocks; `GROUNDED_CONDITION` | `src/farmbench/engine/dairy-operations.ts#TANK_TEMP_SAFE_MAX_C`, `#BULK_TANK_CAPACITY_L`, `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` |
| Handler | Per-tick dairy/ration/health accumulation | `src/farmbench/engine/dairy-operations.ts#dairyTankTick`, `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme` |
| Engine mutation | SCC climb via `mastitisSccUplift` under `MILK_SCC_THRESHOLDS`; temperature via `nextTankTempC` with serviced cooler capacity (`servicedCoolerCapacityCPerTick` / `bulkTankCoolerCapacityCPerTick` / `coolerForHerd`); spoilage/dump via `tankDumpShare` / `tankDumpNotice`; wear via `applyMachineWear`; hazard via `breakdownHazard` | `src/farmbench/engine/dairy-operations.ts#MILK_SCC_THRESHOLDS`, `#mastitisSccUplift`, `#nextTankTempC`, `#servicedCoolerCapacityCPerTick`, `#bulkTankCoolerCapacityCPerTick`, `#coolerForHerd`, `#tankDumpNotice`, `#tankDumpShare`, `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard` |
| Scheduler/Night caller | Night tick compounds SCC/temperature/spoilage/wear night after night | `src/farmbench/engine/livestock-tick.ts#dairyTankTick` |
| Persisted state | Clamped SCC bands, temperature history, dumped/spoiled shares, wear, service debt — integer-settled (`dumpedMilkLossCents`, `milkSettlementValueCents`) | `src/farmbench/engine/dairy-operations.ts#dumpedMilkLossCents`, `#milkSettlementValueCents` |
| Observation/alert | Rising SCC/tank-temperature/grounded alerts escalate before the dump/stranding | `src/farmbench/engine/dairy-operations.ts#bulkTankObservation`, `src/farmbench/engine/herd-health-programme.ts#herdHealthAlerts` |
| Recovery action | Timely milking, correct ration, serviced cooler arrest each progression at bounded residual damage | `src/farmbench/engine/dairy-operations.ts#bulkTankServiceable` |
| Buyer/disposal gate | Progressive damage flows into grade/discount/dump and lower machine quotes | `src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor`, `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Spoiled/dumped value, repair, health-work and downtime post in integer cents without compounding | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Fully functional**

Evidence class: source-verified
