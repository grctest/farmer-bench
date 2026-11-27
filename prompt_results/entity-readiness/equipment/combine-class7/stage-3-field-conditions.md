# Stage 3 — Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Stage verdict:** Functional (one minor warm-season breakdown-wear inconsistency, `CC7-011`). All evidence `source-verified`; runtime `not re-probed`. Seed 7 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Mud water fraction ≥0.85 → wear ×2.5 | `engine/machinery.ts#MUD_WEAR_WATER_FRACTION:75`, `#MUD_WEAR_MULTIPLIER:79`, `#weatherWearMultiplier:95-118` | `source-verified` | Effective | Pass — dry trafficable field inside the 500 L radius yields multiplier 1 |
| Frozen ground <2 °C → wear ×1.6; forced untrafficable → ×1.5 | `engine/machinery.ts#FROZEN_WORK_TEMPERATURE_C:77`, `#FROZEN_WEAR_MULTIPLIER:81`, `#FORCED_WORK_WEAR_MULTIPLIER:89`; `weatherWearMultiplier:101-117` composes `base × forced` | `source-verified` | Effective | Pass — forced mud is 2.5 × 1.5 = 3.75, not a flat 1.5 (prompt lists alternatives) |
| `applyMachineWear` exact formula and cold-season factor | `engine/machinery.ts#applyMachineWear:175-198` (`wearPoints = min(5, hours × wearFactor × 0.1 × weatherMultiplier)`); `engine/machinery-system.ts:218` (`wearFactor = freezing ? COLD_WEAR_MULTIPLIER(2) : 0.5`); `engine/machinery.ts#COLD_WEAR_MULTIPLIER:83` | `source-verified` | Executed / Effective | Pass — cold 2 vs warm 0.5; breakdown branch at `machinery-system.ts:232` hardcodes 2 (`CC7-011`) |
| `machineGrounded`/`GROUNDED_CONDITION` stops impossible work | `engine/machinery.ts#GROUNDED_CONDITION:332`, `#machineGrounded:401-403`; callers `engine/scheduler/machine-capability.ts:81-92`, `tools/registry-work-order-activation.ts:116-128`, `engine/scheduler/capacity.ts:65,91`, status `tools/registry/machinery.ts:248` | `source-verified` | Reachable / Effective | Pass — starting combine at 60 is not grounded; below 40 is refused with `grounded_until_serviced` |
| 32 L/h burn debited against 500 L tank | `catalog/data/equipment.json` (`fuel_l_per_hour=32`, `fuel_capacity_l=500`); `engine/machinery-system.ts#fuelRateLPerHour:378-398`, `machineFuelBurnL` call `:198-203`, `fuelBurnAgainstReserve:253-258`; `engine/machinery.ts#machineFuelBurnL:971-995`, `#fuelBurnAgainstReserve:912-932` | `source-verified` | Executed / Effective | Pass — tank never below `FUEL_TANK_RESERVE_L=5` (`machinery.ts:819`) |
| Terrain fuel uplift | `engine/machinery.ts#terrainFuelUplift:121-140`; `engine/machinery-system.ts:193-197` | `source-verified` | Effective | Pass — mud +15%, frozen +5%, forced +10%, capped with calibration/weight at `:193-197` |
| Rock ingestion 25,000¢ + 2 downtime days | `engine/harvest.ts#ROCK_INGESTION_DAMAGE_CENTS:327`, `#ROCK_INGESTION_DOWNTIME_DAYS:330`, `#rockIngestionOutcome:343-354`, `#applyHarvestDowntime:357-374`; caller `engine/crop-completion.ts:1003-1019` | `source-verified` | Settled / Observable | Pass — damage posted and `readyTick` held by `readyTickAfterDays` (`machinery.ts:645-653`) |

## Full end-to-end trace

- **Public tool / exact schema:** `harvest_field` carries `trafficOverride` (generated closed schema); no separate weather/terrain tool. Condition 60 combine is bound via `activate_work_order`.
- **Registration / availability predicate:** work-order tools in `tools/registry-work-orders.ts`; machinery system is a registered tick slot `name:'machinery'` (`engine/machinery-system.ts:149`); no placeholder.
- **Handler:** `harvest_field` builder (`tools/registry-work-order-harvest.ts:311-409` for zoned path; `registry-work-order-harvest.ts:274-303` for whole-field).
- **Engine mutation:** `workWeatherContext` (`engine/machinery-system.ts:97-140`) derives `waterFraction`, `temperatureC`, `trafficabilityReason` from field soil + `weatherForRunDay`; `applyMachineWear` updates `condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`; `fuelBurnAgainstReserve` updates `fuelTankL`.
- **Scheduler / Night caller:** `createMachinerySystem.run` (`machinery-system.ts:144-376`) runs after scheduler in `CANONICAL_SYSTEM_ORDER` (`engine/tick.ts:26-43`); `runScheduledMaintenance` at Night `:301-303`.
- **Persisted state + invariants:** `machine.condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL`; `assertConditions` bounds condition 0..100 (`invariants-extra.ts:662-668`); money checks at `invariants.ts:896-905`.
- **Observation / alert:** `NOTICE-FUEL-GELLING` (`machinery-system.ts:867-917`), `NOTICE-FUEL-RESERVE-LOW` (`:923-952`), `NOTICE-COLD-EXPOSURE` (`:1124-1135`); status exposes `mudWorkHours`/`weatherWearDeltaPct` (`tools/registry/machinery.ts:285-286`).
- **Ledger / NAV settlement:** wear recomputes resale through `withRecomputedResale` (`engine/machinery.ts:286-298`); rock damage posts via ledger in crop-completion; fuel cost posting caveat `CC7-004` (stage 5).
- **Callers / rollback / duplicates / units:** all helpers have live callers; `weatherWearMultiplier` is pure and bounded; rejection paths leave state unchanged; source-only rollback not runtime-probed.

## Finding references

- `CC7-011` — breakdown wear branch uses `wearFactor: 2` even on warm days (Low).
- `CC7-004` — duplicated fuel cash charge between scheduler and the fuel-regime tank draw (Medium; stage 5).
