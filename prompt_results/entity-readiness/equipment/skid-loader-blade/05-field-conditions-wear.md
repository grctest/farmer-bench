# Stage 5 — Field conditions and wear

**Verdict: Fully functional** (with one Low observation/consistency finding, BLF-FUEL-CATALOG). Mud/frost/forced-site wear factors, grounding and fuel burn are live for the blade; 5 L/h is charged to the power unit's 70 L tank.

**Persona:** seed `3`, `standard`, 365 days. **Runtime:** not re-probed; source-verified.

## Evidence matrix

| Gate | Public tool / action & schema | Registration & availability | Handler / engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Wear factors | read via `get_machinery_status` (`mudWorkHours`, `weatherWearDeltaPct`, `grounded`) | status order 43, phase `*` | `applyMachineWear` = hours × wearFactor × 0.1 × weatherMultiplier × (1 + overloadUplift), capped 5 h | Night machine pass applies wear to power unit **and** attachment via `workingMachineId` | `condition`, `engineHours`, `mudWorkHours`, resale recompute | `get_machinery_status` + mud alert (`enablingTool: get_field_status`) | wear debited to `repairs` via `postWorkOrderCosts` | `machinery.ts#applyMachineWear` (265), `#weatherWearMultiplier` (179), `machinery-system.ts` (318–408) | source-verified | Pass |
| Mud/frost/forced | `trafficOverride` on work order | `start_work_order` / construct effect | mud 2.5×, frozen 1.6×, forced 1.5×; cold 4× | terrain context from `workWeatherContext` | `weatherWearDeltaPct`, `mudWorkHours` | `machine:mud` alert | fuel uplift + wear | `machinery.ts` (160–175), `#terrainFuelUplift` (205) | source-verified | Pass |
| Grounded | `machineGrounded` | n/a | condition < `GROUNDED_CONDITION = 40` → machine returns no work, order paused | Night pass adds `grounded` set, `pauseWorkOrder('machine grounded — service required')` | `condition`, `pausedReason` | `MACHINE_GROUNDED` notice + condition-service alert (`repair_machine`) | n/a | `machinery.ts#machineGrounded` (722), `#GROUNDED_CONDITION` (651), `machinery-system.ts` (335–344, 541–551, 638–648) | source-verified | Pass |
| Fuel 5 L/h / 70 L | `refuel`, `get_machinery_status` (tank, usable, reserve) | `refuelToolEntry` registered once | blade stamps 70 L via `loaderFuelStamp`; rate from `FALLBACK_BURN_L_PER_H.loader = 5` | power unit only burns (`isPowerUnit`), debited against its tank | `fuelTankL`, `fuelCapacityL` | reserve alerts (`refuel`), status `usableFuelL` | fuel debit via `fuelConsumptionPosting` | `registry/machinery.ts#loaderFuelStamp` (136), `machinery.ts#defaultFuelCapacityL` (1534), `machinery-system.ts` (146, 382–416) | source-verified | Pass (Low finding) |

## Complete trace

- **Weather wear.** `weatherWearMultiplier` returns mud 2.5× when water fraction is high, frozen 1.6× below 2 °C, 1× otherwise, ×1.5 when `trafficOverride` is true; `COLD_WEAR_MULTIPLIER = 4` applies on freezing nights. `applyMachineWear` multiplies by these and adds `loaderOverloadWearUpliftPct` for overloaded lifts, caps wear at 5 points, lowers condition, increments engine hours and recomputes resale via `withRecomputedResale`. The Night machine pass applies this to both the bound power unit and the working attachment resolved by `workingMachineId` — so the blade's own condition/hours change with the work it performs.
- **Grounding.** `machineGrounded(machine)` is condition < 40. A machine crossing that threshold stops work and pauses its order; a separate condition-service alert names `repair_machine`.
- **Fuel.** The blade's catalog `fuel_capacity_l`/`fuel_l_per_hour` are null, but `buy_machine` calls `loaderFuelStamp`, which stamps a 70 L tank (`defaultFuelCapacityL('loader') = 70`). `fuelRateLPerHour` falls back to `FALLBACK_BURN_L_PER_H.loader = 5` L/h. The Night pass burns fuel only for `isPowerUnit` (the machine whose id equals `order.machineId`), drawing from that tank via `fuelBurnAgainstReserve` with a 5 L reserve floor; the dry case pauses the order. So fuel is debited against the machine actually powering the work — the base loader if the blade is configured as an attachment, or the blade itself if bound as the self-propelled power unit. This satisfies "against the correct machine."
- **Low finding BLF-FUEL-CATALOG.** `get_machinery_status` reports `pumpRateLPerHour` from the catalog's null `fuel_l_per_hour`, so the published rate is `null` while the engine burns 5 L/h — a Low observation/consistency drift; fix in findings doc.

**Finding(s):** BLF-FUEL-CATALOG (Low, open). Back to the [pack index](README.md).
