# Stage 3 — Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Stage verdict:** Functional for the published multipliers and grounding predicate. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Best = dry, trafficable field inside 250 L tank radius | `catalog/data/equipment.json:56` (250 L); `machinery.ts#weatherWearMultiplier:95-118` neutral when no mud/frozen; `machinery-system.ts#workWeatherContext:97-140` | `source-verified` | Effective | Pass |
| Mud water fraction ≥0.85 → wear ×2.5, frost <2 °C → ×1.6, forced override ×1.5 | `engine/machinery.ts#weatherWearMultiplier:95-118` (constants `:75-89`) | `source-verified` | Effective | Pass |
| `applyMachineWear` = `min(5, hours × wearFactor × 0.1 × weatherMultiplier)`; cold-season factor 2 vs warm 0.5 | `engine/machinery.ts#applyMachineWear:175-198` (`:181-183`); `machinery-system.ts:218` (`wearFactor = freezing ? 2 : 0.5`) | `source-verified` | Executed / Effective | Pass (breakdown path hardcodes 2 — `RC150-013`) |
| `machineGrounded` / `GROUNDED_CONDITION` stops impossible work | `engine/machinery.ts#GROUNDED_CONDITION:332`, `#machineGrounded:401-403`; `scheduler/machine-capability.ts:81-92` (returns `MACHINE_OUT_OF_SERVICE`); `scheduler/capacity.ts:90-92` | `source-verified` | Reachable | Pass |
| `machineFuelBurnL` debits 14 L/h against the tank | `machinery.ts#machineFuelBurnL:971-995`; `machinery-system.ts#fuelRateLPerHour:378-398` (catalog `fuel_l_per_hour` = 14 from `equipment.json:42`); tank draw `machinery-system.ts:192-203,253-258` | `source-verified` | Effective | Pass |
| Trafficability reason is read from soil seam | `machinery.ts#MachineWeatherContext:61-72`; `machinery-system.ts:135-137` (`soilTrafficabilityReason`); `terrainFuelUplift:120-140` | `source-verified` | Effective | Pass |

Source-derived arithmetic (no runtime implication): 4 field hours on saturated ground at warm factor 0.5 → `min(5, 4 × 0.5 × 0.1 × 2.5) = 0.5` condition points; same hours forced untrafficable → `4 × 0.5 × 0.1 × (2.5 × 1.5) = 0.75`; frozen warm-season → `4 × 0.5 × 0.1 × 1.6 = 0.32`; cold-season freezing factor 2 on 4 dry hours → `0.8`. Fuel at 14 L/h over 4 h with mud uplift 0.15 → `4 × 14 × 1.15 = 64.4 L`, inside the 250 L tank (usable 245 L above the 5 L reserve).

## Full end-to-end trace

- **Public tool / exact schema:** no direct "work field in mud" action; the relevant public reads are `get_observation` / `get_machinery_status` (`action: status`) and the work-order tools (`create_work_order`, `activate_work_order`) whose generated schemas expose `fieldId`, `operation`, `machineId`, `attachmentId`. `configure_machine` admits a `trafficOverride` only through order `effectData`, not as a standalone public argument.
- **Registration / availability predicate:** `get_machinery_status` registered once (`machinery.ts:184`, `registry.ts:169`); work-order tools grouped in `tools/registry-work-orders.ts`; all phase-gated, no machinery availability predicate (`registry.ts:498-517`).
- **Handler:** `machineryToolEntries#get_machinery_status:machinery.ts:190-303`; scheduler completion path `scheduler/index.ts:1560-1585`; Night machinery pass `machinery-system.ts#createMachinerySystem:144-376`.
- **Engine mutation:** `applyMachineWear` writes `condition`, `engineHours`, `resaleValueCents` (via `withRecomputedResale:286-298`), and `mudWorkHours`/`weatherWearDeltaPct` when multiplier > 1 (`machinery.ts:189-196`); `fuelBurnAgainstReserve:912-932` clamps tank at 5 L.
- **Scheduler / Night caller:** `createMachinerySystem.run` resolves field soil/weather at `:174-180`, computes `wearFactor` at `:218`, applies wear `:229/249`, draws fuel `:192-203,253-258`; `postWorkOrderCosts` at `scheduler/index.ts:1579-1585` posts priced fuel/wear cost with `weatherWearMultiplier` at `:1578`.
- **Persisted state + invariants:** `machine.condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL`; `assertStateInvariants` money/integer checks (`invariants.ts:896-905`); `runTick` assertion (`tick.ts:102-104`).
- **Observation / alert:** status exposes `mudWorkHours`, `weatherWearDeltaPct`, `grounded`, `usableFuelL`, `lowFuelReserve`, `freezing`, `freezingBasis` (`machinery.ts:248-286`); no mud/frost-specific enabling tool (`RC150-007`).
- **Ledger / NAV settlement:** wear changes NAV through `withRecomputedResale` → `realisticResaleValueCents`; fuel cost posts via `fuelConsumptionPosting`/`postWorkOrderCosts` (`machinery.ts:770-794`, `scheduler/index.ts:1579`).
- **Callers / rollback / duplicates / units:** weather context is neutral when soil/weather absent (`machinery-system.ts:97-140`); `applyMachineWear` clamps hours at ≥0 and wearPoints at ≤5; no caller-controlled weather multiplier is accepted by any tool.

## Finding references

- `RC150-013` — breakdown wear path hardcodes cold-season factor 2 and cold-exposure bypasses the canonical resale write (Low).
- `RC150-007` — weather/fuel machine notices are passive (Medium).
