# Stage 5 — Field conditions and wear (`skid_loader_forks`)

**Stage verdict: Functional (source-verified; FRK-04 attribution drift).**

| Gate | Evidence |
|---|---|
| Systems | `machinery` and `scheduler` tick systems (no dedicated wear tool). |
| Registration | `createMachinerySystem`/`createSchedulerSystem` in standard system set; `runTick` validates the set. |
| Engine | `applyMachineWear` caps 5 points, recomputes resale (`machinery.ts:232-255`); `weatherWearMultiplier` mud ×2.5/frozen ×1.6/forced ×1.5 (`:131-175`); `terrainFuelUplift` 0.15/0.05/0.10 (`:178-197`); reserve floor 5 L (`#FUEL_TANK_RESERVE_L`, `:1121`). |
| Scheduler/Night | Grounded machines pause and do not accrue wear/hours (`machinery-system.ts:280-293`); tank draw before wear (`:324-363,409-423`); completion fuel/wear posted (`scheduler/index.ts:2090-2113`). |
| State/invariants | Condition/hours/mud hours/tank persisted; resale recomputed on each write. |
| Observation | Status and `buildObservation` publish reserve/condition/cold rows (`observe.ts:184-201`; `observe-views.ts:1522-1541`). |
| Ledger/NAV | Fuel cash posted; condition changes NAV once. |
| Symbols | `machinery.ts#applyMachineWear/#weatherWearMultiplier/#machineGrounded/#machineFuelBurnL`; `machinery-system.ts:100-106`; `registry/machinery.ts:159-174`. |

**Evidence matrix:** field factors apply to any bound machine — source-verified. 5 L/h from loader's tank — **stale**: `loaderFuelStamp` stamps each loader-family machine with a 70 L tank; forks catalog `fuel_l_per_hour`/`fuel_capacity_l` null (`equipment.json:504,517`), rate falls back to 5 L/h and debits the forks' own record (FRK-04, Low). Grounded gate — source-verified (`machinery.ts:509,578-580`).

**Finding FRK-04 (Low):** document per-attachment tanks or publish effective rate in status (`registry/machinery.ts:833-835`). **Regressions:** positive — status rate equals debited rate; negative — empty tank blocks work without wear/hours.
