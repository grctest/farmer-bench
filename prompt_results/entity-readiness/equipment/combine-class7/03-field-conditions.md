# Stage 3: Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Stage verdict: Fully functional** — all claims **source-verified** from current `src/`; no runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | condition/weather state exposed through `get_machinery_status` and observations; work-order tools carry `trafficOverride` |
| Reachable | PASS | trafficability/fuel/cold gates evaluated at activation and in the Night wear pass |
| Executed | PASS | `applyMachineWear`, `weatherWearMultiplier`, `machineFuelBurnL`, `machineGrounded` all called by `createMachinerySystem` |
| Effective | PASS | condition, engineHours, `mudWorkHours`, `weatherWearDeltaPct`, fuelTankL and `outOfService` persist |
| Observable and recoverable | PASS | `lowFuelReserveObservation`, `FUEL_RESERVE_LOW`, `MACHINE_GROUNDED` notices with enabling tools |
| Settled and durable | PASS | canonical `withRecomputedResale` on every condition write; invariants post-invoke/tick |
| Repeatable and economical | NOT VERIFIED | no seeded dispatcher run was executed |

## End-to-end trace

| Step | Current source (exact symbol) | Evidence |
|---|---|---|
| Wear formula | `src/farmbench/engine/machinery.ts#applyMachineWear`: `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1 + overloadWearUplift))`; condition and engineHours updated through `withRecomputedResale` | source-verified |
| Weather multiplier | `src/farmbench/engine/machinery.ts#weatherWearMultiplier`: mud `waterFraction ≥ 0.85` → 2.5; frozen (`temperatureC < 2` or `freezing`) → 1.6; `trafficOverride` → ×1.5; rounded 4 dp | source-verified |
| Cold season | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` lines 438–440: `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER 4 : 0.5) × (1 + fuelQualityUpliftPct(machine))`, stamped as `appliedWearMultiplier` when freezing | source-verified |
| Fuel | `src/farmbench/engine/machinery.ts#machineFuelBurnL` = `hours × rateLPerHour × (1+calibration+terrain+quality uplifts)` rounded; `fuelBurnAgainstReserve` honors 5 L floor and marks `dry`; `machineFuelBurnL` debits 32 L/h for `combine_class7` (`fuel_l_per_hour` 32) | source-verified |
| Grounding | `src/farmbench/engine/machinery.ts#machineGrounded`/`GROUNDED_CONDITION 40`; `machineWorkRateFactor` returns 0 below 40; Night pass pauses bound orders `MACHINE_GROUNDED` with `repair_machine` hint | source-verified |
| Trafficability | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` resolves `soilTrafficabilityReason(field.soil)` and pauses frozen ground unless `trafficOverride`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` applies the same cold/ground gates | source-verified |
| Rock ingestion | `src/farmbench/engine/harvest.ts#rockIngestionOutcome` → 25,000¢ `ROCK_INGESTION_DAMAGE_CENTS` + 2 days `ROCK_INGESTION_DOWNTIME_DAYS`; `applyHarvestDowntime` sets `outOfService`/`readyTick`; `crop-completion-harvest.ts#postHarvestLedger` posts the 25,000¢ repairs/cash pair once | source-verified |
| Observation | `src/farmbench/engine/machinery.ts#lowFuelReserveObservation`/`FUEL_RESERVE_LOW_ALERT_CODE`; `get_machinery_status` publishes `mudWorkHours`, `weatherWearDeltaPct`, `lowFuelReserve`, `freezingBasis`, `coldStartRiskPct` | source-verified |

## Entity-specific checks

- Best case: dry trafficable field, tank above 5 L reserve, inside 500 L capacity — wear factor 0.5, no weather multiplier, no cold uplift.
- Worst case: mud 2.5×, frozen 1.6×, forced untrafficable ×1.5, cold-season 4× all feed the same persisted condition write; grounded (<40) stops binding and work.
- The 32 L/h rate and 500 L capacity are catalog authorities (`combine_class7.fuel_l_per_hour`, `.fuel_capacity_l`), not caller supplied.

## Findings

- No stage-specific finding.

Back to the [index](README.md).
