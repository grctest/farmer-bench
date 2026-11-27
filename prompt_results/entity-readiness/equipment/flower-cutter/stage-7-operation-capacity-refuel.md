# Stage 7 — Operation, capacity, buffers and refuel (`flower_cutter`)

**Stage verdict: Functional (source-verified; FC-05 attribution note).**

| Gate | Evidence |
|---|---|
| Tools | `start_work_order`/`harvest_field`, `manage_harvest` (crew), `hold_flowers` (`registry/storage.ts:1057,1525`), `refuel_machine` (`registry/machinery-logistics.ts`). |
| Schema | `start_work_order` admits `fieldId`, `acres`, `machineId`; storage `hold_flowers` admits lot/structure/capacity keys. |
| Engine | `storageCapacityAvailable` bounds intake (`storage-logistics.ts:371`); `flower_cutter.acres_per_hour = 2.5` catalog rate; `machineWorkRateFactor` scales by condition; partial-acre orders report `partial`; `fuelCapacityFor` returns null for implements (`machinery-system.ts:668-674`); `workOrderFuelBurnL` returns 0 when no tank/rate and no refuel (`machinery-system.ts:718-725`). |
| Scheduler/Night | `bookCustomCrew` crew window gate (stage 4); scheduler posts fuel/wear from the **bound power unit**; cooler capacity is enforced in the storage tool. |
| State/invariants | Cut lots carry integer bunch quantities and flower grade (`flower-contract.ts`); no fractional-bunch mint found. |
| Observation/alert | Full cooler rejects with a next step; empty tractor tank queues refuel via reserve alert. |
| Ledger/NAV | Crew cost and tractor fuel post once; held bunches stay inventory. |
| Symbols | `storage-logistics.ts#storageCapacityAvailable`; `machinery-system.ts#fuelCapacityFor/#workOrderFuelBurnL`; `registry/storage.ts#hold_flowers`. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| Cut-stem/cooler capacity gates bunch intake | source-verified | `hold_flowers` and storage capacity checks. |
| Partial field stops at stored boundary | source-verified | Harvest work-order partial acres supported. |
| Empty tank queues refuel instead of silent pass | source-verified for fuel-regime machines | Reserve gate applies to the tractor; see FC-05. |
| Diesel debited against the cutter | **source-verified refutation** | The cutter has no catalog tank or burn rate (`equipment.json:751,765`); `fuelCapacityFor` returns null and `workOrderFuelBurnL` returns 0 for it; fuel is debited against the bound tractor. FC-05 (Low). |

**Findings:** FC-05. **Regressions:** positive — a full cooler refuses `hold_flowers` with an actionable next step; negative — a fuel-dry tractor pauses the order with no free cut.
