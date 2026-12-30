# 03 — Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Stage verdict: Fully functional (source-verified).** The wear multiplier,
grounding rule, 32 L/h burn and rock-ingestion penalty match the published
mechanics; no defect found in this stage.

## Evidence matrix

| Gate | Finding | Evidence | Class |
|---|---|---|---|
| Wear formula | `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` (extra `(1 + loaderOverloadWearUpliftPct)` only when loader lift args are supplied) | `engine/machinery.ts#applyMachineWear` | source-verified |
| Mud | water fraction ≥ 0.85 → ×2.5 (else frozen < 2 °C → ×1.6); `trafficOverride` ×1.5 | `engine/machinery.ts#weatherWearMultiplier` | source-verified |
| Cold season | `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER : 0.5)`; `COLD_WEAR_MULTIPLIER = 4` | `engine/machinery-system.ts` (Night wear pass); `engine/machinery.ts#COLD_WEAR_MULTIPLIER` | source-verified |
| Grounding | `GROUNDED_CONDITION = 40`; `machineGrounded` → `machineCapabilityVerdict` refuses `MACHINE_OUT_OF_SERVICE` with `enablingTool: repair_machine` | `engine/machinery.ts#machineGrounded`, `#GROUNDED_CONDITION`; `engine/scheduler/machine-capability.ts` | source-verified |
| Fuel burn | `machineFuelBurnL(hours, rateLPerHour, …)`; catalog 32 L/h; machine tank 500 L | `engine/machinery.ts#machineFuelBurnL`; `equipment.json` | source-verified |
| Tank draw | `fuelBurnAgainstReserve` keeps the 5 L floor and returns `dry`/`lowReserve` | `engine/machinery.ts#fuelBurnAgainstReserve`, `#FUEL_TANK_RESERVE_L` | source-verified |
| Trafficability / frozen | field gates from `soilTrafficabilityReason`; frozen-ground pause `FROZEN_GROUND` with override | `engine/soil.ts#soilTrafficabilityReason`; `engine/machinery-system.ts` | source-verified |
| Rock ingestion | no trap + rock → 25,000¢ damage + 2 downtime days; `applyHarvestDowntime` sets `outOfService` + `readyTick` | `engine/harvest.ts#rockIngestionOutcome`, `#ROCK_INGESTION_DAMAGE_CENTS`, `#applyHarvestDowntime`; `engine/crop-completion-harvest.ts` | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tools | `activate_work_order`, `harvest_field`, `get_field_status`, `get_machinery_status` |
| Registration | `registry-work-order-activation.ts`, `registry/field-work.ts`, `registry/observability.ts`, `registry/machinery.ts` |
| Handler | activation → `machineCapabilityVerdict`; Night → `createMachinerySystem` wear/fuel pass |
| Engine mutation | Night pass mutates machine condition, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL`; rock path mutates `outOfService`/`readyTick` |
| Scheduler / Night | `engine/machinery-system.ts#createMachinerySystem` → `applyMachineWear`, `fuelBurnAgainstReserve`; `runScheduler` re-runs verdict on resume |
| Persisted state | `condition`, `engineHours`, `fuelTankL`, `mudWorkHours`, `weatherWearDeltaPct`, `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus` |
| Observation | `get_machinery_status`; alerts `machine:mud`, `machine:condition_service`, `FUEL_RESERVE_LOW`; notices `MACHINE_GROUNDED`, `FROZEN_GROUND` |
| Ledger / NAV | rock damage posts repairs/cash in harvest completion; wear writes recomputed `resaleValueCents` via `withRecomputedResale` |
| Invariants | `assertStateInvariants` bounds condition 0..100, non-negative fuel ≤ capacity, non-negative hours |

## Runtime

Not probed.

