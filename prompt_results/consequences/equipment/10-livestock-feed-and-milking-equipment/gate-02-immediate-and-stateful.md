# Gate 2 — Immediate and stateful (feed/milking)

The first material effect of every reachable trigger changes persisted machine condition/fuel/out-of-service, herd health/SCC, ration, tank temperature, milk grade/quantity, inventory or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Wrong/contaminated ration order; missed milking; cooling-service lapse; breakdown-forcing neglect | `src/farmbench/engine/livestock-ration.ts#evaluateRation`, `src/farmbench/engine/dairy-operations.ts#milkAndBlock` |
| Registration/availability predicate | `machineGrounded` / `GROUNDED_CONDITION` gate rebinding; `bulkTankServiceable` gates cooling | `src/farmbench/engine/machinery.ts#machineGrounded`, `src/farmbench/engine/dairy-operations.ts#bulkTankServiceable` |
| Handler | Ration/milking/tank handlers persist first mutations in the same call | `src/farmbench/engine/livestock-ration.ts#assessFeedHazard`, `src/farmbench/engine/dairy-operations.ts#dairyTankTick` |
| Engine mutation | `applyMachineWear` (mixer/parlor/tank machines); `missedMilkingFactor` + `mastitisSccUplift`; `nextTankTempC` / `headWeightedTankTempC`; `milkSpoilageShare` / `tankDumpShare` | `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor`, `#mastitisSccUplift`, `#nextTankTempC`, `#headWeightedTankTempC`, `#milkSpoilageShare`, `#tankDumpShare` |
| Scheduler/Night caller | First Night tick after the trigger folds the mutation into herd/tank state | `src/farmbench/engine/livestock-tick.ts#dairyTankTick` |
| Persisted state | Machine condition/fuel/`outOfService`; `herdRationStatus`; SCC/mastitis pressure; tank temp/cooling flag; milk grade/quantity; inventory lots | `src/farmbench/engine/livestock-ration.ts#herdRationStatus`, `#FEED_HAZARD_CODES`, `#feedHazardFromCatalog` |
| Observation/alert | First status/alert reads the same mutated seam | `src/farmbench/engine/dairy-operations.ts#bulkTankObservation`, `#tankCoolingOk` |
| Recovery action | Every first mutation has a paired paid recovery writer | `src/farmbench/engine/machinery.ts#repairMachine` |
| Buyer/disposal gate | Grade/quotes read the mutated truth immediately | `src/farmbench/engine/dairy-operations.ts#milkGrade`, `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Feed/milk removal and loss post through the ledger into NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Unreachable triggers (spill, fire) have no first mutation by definition; see Gate 1.

Verdict: **Fully functional**

Evidence class: source-verified
