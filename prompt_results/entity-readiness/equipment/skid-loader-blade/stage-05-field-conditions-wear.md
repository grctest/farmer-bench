# Stage 5 — Field conditions and wear (`skid_loader_blade`)

**Stage verdict: Functional (source-verified; BLF-04 fuel attribution drift).**

| Gate | Evidence |
|---|---|
| Tools/systems | Tick systems `machinery` and `scheduler` (no dedicated wear tool). |
| Registration | `createMachinerySystem` / `createSchedulerSystem` in `createStandardSystems`; system set validated by `runTick`. |
| Engine | `applyMachineWear` caps 5 points and recomputes resale (`machinery.ts:232-255`); `weatherWearMultiplier` mud ×2.5, frozen ×1.6, forced ×1.5 (`:131-175`); `terrainFuelUplift` 0.15/0.05/0.10 (`:178-197`); `fuelBurnAgainstReserve` keeps 5 L floor (`:1221-1241`). |
| Scheduler/Night | Machinery pass pauses grounded machines and draws tank fuel (`machinery-system.ts:280-423`); scheduler posts completion fuel/wear (`scheduler/index.ts:2090-2113`). |
| State/invariants | Condition, `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL` persisted; resale recomputed on every write. |
| Observation | Status and `buildObservation` publish reserve/service/condition rows (`observe.ts:184-201`; `observe-views.ts:1522-1541`). |
| Ledger/NAV | Fuel cash posted by scheduler; condition alters NAV once. |
| Symbols | `machinery.ts#applyMachineWear/#weatherWearMultiplier/#machineGrounded/#machineFuelBurnL`; `machinery-system.ts:100-106`; `registry/machinery.ts:159-174`. |

**Evidence matrix:** mud/frost/forced factors apply to any bound machine including the blade — source-verified. 5 L/h from loader's tank — **premise stale**: `loaderFuelStamp` stamps each loader-family machine with its own 70 L tank; blade catalog `fuel_l_per_hour`/`fuel_capacity_l` are null (`equipment.json:474,489`), so burn uses `FALLBACK_BURN_L_PER_H['loader'] = 5` and is debited to the blade's own machine (BLF-04, Low). Grounded gate — source-verified (`machinery.ts:509,578-580`; `machinery-system.ts:284-293`).

**Finding BLF-04 (Low):** document shared-vs-own tank semantics or publish the effective fallback in status (`registry/machinery.ts:833-835`). **Regressions:** positive — blade shows the rate actually debited; negative — empty tank blocks work without wear/hours.
