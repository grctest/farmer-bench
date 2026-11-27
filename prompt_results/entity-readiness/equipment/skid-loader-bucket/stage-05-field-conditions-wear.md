# Stage 5 — Field conditions and wear (`skid_loader_bucket`)

**Stage verdict: Functional (source-verified; fuel attribution differs from prompt premise — SLB-04).**

## Full trace

| Gate | Evidence |
|---|---|
| Tools | No dedicated wear tool; wear is imposed by the machinery and scheduler tick systems. `refuel_machine` / `lay_up_machine` live in `registry/machinery-logistics.ts`. |
| Registration/availability | `createMachinerySystem` (tick system `machinery`) and `createSchedulerSystem` (`scheduler`) are part of `CANONICAL_SYSTEM_ORDER` via `createStandardSystems`. |
| Handler/engine | `applyMachineWear` bounds wear at 5 points/pass and recomputes resale from the stable basis (`machinery.ts:232-255`); `weatherWearMultiplier` applies mud ×2.5, frozen ×1.6 and forced-site ×1.5 (`machinery.ts:131-175`); `terrainFuelUplift` applies +0.15/+0.05/+0.10 (`machinery.ts:178-197`). |
| Scheduler/Night | `createMachinerySystem` re-validates every tick, pauses grounded machines, rolls breakdown with cold risk, and draws tank fuel through `fuelBurnAgainstReserve` (`machinery-system.ts:280-423`); scheduler posts fuel/wear costs at completion (`scheduler/index.ts:2090-2113`). |
| Persisted state/invariants | Condition 0..100, `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL` persisted; resale recomputed on every condition write via `withRecomputedResale`. |
| Observation/alert | `get_machinery_status` publishes `grounded`, `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL`, `usableFuelL`, `lowFuelReserve`; `buildObservation` publishes per-machine cold/water/condition rows (`observe.ts:184-201`, `observe-views.ts:1522-1541`). |
| Ledger/NAV | Fuel cost posted by scheduler completion; condition change changes NAV once through `resaleValueCents`. |
| Exact symbols | `machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#machineGrounded` (`:578-580`), `#machineFuelBurnL` (`:1280-1304`), `machinery-system.ts#FALLBACK_BURN_L_PER_H` (`:100-106`), `registry/machinery.ts#loaderFuelStamp` (`:159-174`). |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| Mud/frost/forced-site factors apply to the attachment | source-verified | Factors are machine-agnostic and read the worked field's persisted soil/weather context; they apply to any bound machine, including a bucket. |
| 5 L/h from loader's 70 L tank | source-verified with corrected attribution | `loaderFuelStamp` stamps **each loader-family machine**, bucket included, with `fuelCapacityL = 70`, `fuelTankL = 70` (catalog row is null). Burn rate comes from `FALLBACK_BURN_L_PER_H['loader'] = 5` because the bucket's catalog `fuel_l_per_hour` is null. The debit is therefore against the **bucket's own** machine record, not the base loader's. SLB-04 (Low). |
| `GROUNDED_CONDITION` gate | source-verified | `machineGrounded` returns condition < 40; a grounded machine stops wear accumulation and pauses its order (`machinery-system.ts:284-293`). |

**Findings:** SLB-04 (Low). **Regressions:** positive — a bucket working saturated ground accumulates `mudWorkHours` and a ≥2.5× wear multiplier; negative — empty tank (`fuelBurnAgainstReserve.dry`) prevents wear and engine hours for that tick and pauses work.
