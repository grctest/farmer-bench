# Stage 3 — Best and worst field conditions

This stage asks whether weather/trafficability change the second truck's wear and fuel as advertised, and whether impossible travel is genuinely stopped.

## Evidence matrix

| Claim | Evidence class | Source symbol | Gate | Verdict |
|---|---|---|---|---|
| `weatherWearMultiplier` = mud 2.5 (water ≥0.85), frozen 1.6 (<2 °C), ×1.5 forced, rounded | source-verified | `engine/machinery.ts:74-91`, `:95-118` | Effective | Pass |
| `applyMachineWear` = `min(5, hours × wearFactor × 0.1 × weatherMultiplier)`, condition clamped | source-verified | `engine/machinery.ts:175-198` | Effective | Pass |
| Cold-season `wearFactor` 2 vs warm 0.5, selected from `isFreezingSeason` | source-verified | `engine/machinery-system.ts:181`, `:218`, `:232`, `:249`; `engine/machinery.ts:83 COLD_WEAR_MULTIPLIER=2` | Effective | Pass |
| `machineGrounded` / `GROUNDED_CONDITION = 40` stop binding a low-condition machine | source-verified | `engine/machinery.ts:331-332`, `:401-403`; `scheduler/machine-capability.ts:81-92`; `capacity.ts:65` | Effective | Pass |
| Trafficability gate: frozen below 2 °C or ~95% field capacity pauses work unless `trafficOverride` | source-verified | `lat.md/weather.md:40` (intent); `engine/soil.ts#isTrafficable`, `scheduler/index.ts:723-729`, `lat.md/scheduler.md:11` | Executed | Pass (field work); haul not soil-gated |
| Distance fuel at 0.35 L/km from the truck tank | source-verified | `equipment.json:286` declares it; **no TS consumer** (only schema `catalog/equipment.ts:104`) | Effective | **Fail (F-SGT-02)** |
| Engine burn is hours-based with a 10 L/h truck fallback | source-verified | `engine/machinery-system.ts:83-90` (`truck: 10`), `:378-398`, `:192-202`; `engine/machinery.ts:971-995` | Effective | **Fail (F-SGT-02)** |
| Terrain fuel uplift for mud/frozen/forced applied to that hours-based burn | source-verified | `engine/machinery.ts:120-140`; `machinery-system.ts:193-197`, `:446-454` | Effective | Partial (uplift real, base rate wrong) |
| Two trucks double the fuel line | source-verified | `machinery-system.ts:159-260` iterates every machine; two bound haul orders each debit their own tank | Effective | Partial (doubles hours burn, not distance burn) |

## Full trace

**Public tool / action and exact schema.** No truck-specific weather tool. Work is created via `haul_load` (`logistics.ts:617-852`) or field-work tools with `trafficOverride` (`lat.md/scheduler.md:11`; `WorkOrderEffectData.trafficOverride`). Readout via `get_machinery_status` (`machinery.ts:182-305`) which returns `mudWorkHours`, `weatherWearDeltaPct`, `grounded`, `fuelTankL`, `usableFuelL`, `lowFuelReserve`.

**Registration / availability predicate.** Machinery and logistics entries registered once (stage 1/2). No availability predicate on weather; weather is derived from state/seed, not caller arguments.

**Handler.** `haul_load` refuses work when cash < freight; it does not accept caller weather or wear multipliers. `configure_machine` and `calibrate_equipment` take machineId and configuration/calibration kinds only.

**Engine mutation.** `machinery-system.ts` per-machine pass (`:159-260`): finds the active order with `lastProgressTick === clock.ticks`, derives `workWeatherContext` from field soil and seeded weather (`:97-140`), computes `freezing`, `coldRisk`, `burnL`, `probability`, `wearFactor`, rolls breakdown, applies wear and debits the tank via `fuelBurnAgainstReserve` (`engine/machinery.ts:909`). The scheduler separately posts fuel cost using `workOrderFuelBurnL` (`scheduler/index.ts:1566-1585`), so the physical draw and cash cost share the same helper — but both use the hours-based fallback for trucks.

**Scheduler / Night caller.** `createMachinerySystem` runs every tick (`engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `lat.md/simulation.md:13-17`); night passes at `machinery-system.ts:301-314`.

**Persisted state + invariants.** `MachineState.mudWorkHours`, `weatherWearDeltaPct`, `coldStartRiskPct`, `fuelTankL` (augmentation `machinery.ts:45-55`); condition/resale bounds at `invariants.ts:896-903`; non-negative fuel observations in `get_machinery_status`.

**Observation / alert.** `observe-alerts.ts:940-949` surfaces mud-work hours with enabling tool `get_field_status`; service-due and cold-start alerts at `:717-726`, `:921-939`.

**Ledger / NAV settlement.** Wear reduces condition and resale through `withRecomputedResale` (`machinery.ts:286-298`) → NAV bucket (`scoring.ts:461-462`); fuel cash posted by scheduler cost posting and refuel tool.

## Gate assessment

- **Exposed / Reachable / Executed — pass** (generic machinery path).
- **Effective — partial/fail:** weather×wear mechanics are real and per-machine, but the advertised distance-based fuel rate is dead and the engine uses an unpublished 10 L/h fallback. Mud/frozen/forced uplift multiplies the wrong base.
- **Observable and recoverable — pass:** mud/fuel/grounded readouts and alerts are specific.
- **Settled and durable — pass:** wear and fuel persist on the machine record and feed NAV/cash.
- **Repeatable and economical — partial:** the same weather math repeats for any number of trucks, but doubling trucks doubles an incorrect fuel amount, so relative economics are distorted.

Evidence class: **source-verified**; runtime **not re-probed**.
