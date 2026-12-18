# Stage 3 — Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Stage verdict: Fully functional**

Persona seed `combine-c9-audit`, ruleset `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Mud water fraction ≥0.85 → wear ×2.5 | `machinery.ts#MUD_WEAR_WATER_FRACTION = 0.85`, `#MUD_WEAR_MULTIPLIER = 2.5`, `#weatherWearMultiplier` | source-verified | Confirmed |
| Frozen ground below 2 °C → wear ×1.6 | `machinery.ts#FROZEN_WORK_TEMPERATURE_C = 2`, `#FROZEN_WEAR_MULTIPLIER = 1.6` | source-verified | Confirmed |
| Forced untrafficable work → wear ×1.5 | `machinery.ts#FORCED_WORK_WEAR_MULTIPLIER = 1.5`, `#weatherWearMultiplier` | source-verified | Confirmed |
| `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` | `machinery.ts#applyMachineWear` (269–279) | source-verified | Confirmed |
| Cold-season wearFactor 4 vs warm 0.5 | `machinery.ts#COLD_WEAR_MULTIPLIER = 4`; `machinery-system.ts:439` (`freezing ? 4 : 0.5`) | source-verified | Confirmed |
| `machineGrounded` / `GROUNDED_CONDITION` stops impossible work | `machinery.ts#machineGrounded`, `#GROUNDED_CONDITION = 40`; scheduler/capability gates | source-verified | Confirmed |
| `machineFuelBurnL` debits 45 L/h from the 700 L tank | `machinery.ts#machineFuelBurnL`, catalog `fuel_l_per_hour: 45`, `machinery-system.ts:402–408`, `fuelBurnAgainstReserve` | source-verified | Confirmed |
| Rock ingestion → 25,000¢ damage + 2 days downtime | `harvest.ts#ROCK_INGESTION_DAMAGE_CENTS = 25_000`, `#rockIngestionOutcome`; settlement in `crop-completion-harvest.ts:1072` | source-verified | Confirmed |
| Trafficability has frozen-ground and wet thresholds | `weather.md#Work windows` (intent), `soil.ts#isTrafficable`, `work-windows.ts#assessWorkWindow` | source-verified | Confirmed |

## Complete trace

- **Public tool / schema.** No combine-specific field-condition tool; conditions are derived from persisted state and weather. `manage_work_windows` (`registry/work-windows.ts`) publishes the trafficability verdict; `createOperationWorkOrder` / `activate_work_order` accept an explicit `trafficOverride` acknowledgement for forced work.
- **Registration / availability.** `manage_work_windows` single entry (order 108.0, phase `*`), `enable`/`read` actions with optional `fieldId`.
- **Handler / engine mutation.** `applyMachineWear` computes `wearPoints = min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1+overload))` and writes condition/resale/engine-hours through `withRecomputedResale`. `weatherWearMultiplier` picks mud (2.5), frozen (1.6) or neutral, then multiplies by forced-work 1.5. `terrainFuelUplift` charges +15% mud / +5% frozen / +10% forced. `machineFuelBurnL` returns `round(hours × rate × (1 + calibration + terrain + quality) × 100)/100`.
- **Scheduler / Night caller.** `createMachinerySystem` Night pass (machinery-system.ts:310–529) resolves `operatingOrder`, derives weather context (`workWeatherContext`), computes `freezing` via `isFreezingSeason`, wearFactor `freezing ? COLD_WEAR_MULTIPLIER : 0.5`, fuel burn, and rolls breakdown; grounded machines pause their bound order (lines 335–343, 541–549).
- **Persisted state / invariants.** `MachineState.condition`, `engineHours`, `resaleValueCents`, `mudWorkHours`, `weatherWearDeltaPct`, `appliedWearMultiplier`, `fuelTankL`; invariants bound condition/hours/fuel.
- **Observation / alert.** `get_machinery_status` publishes `mudWorkHours`, `weatherWearDeltaPct`, `freezing`, `grounded`, `fuelTankL`, `usableFuelL`, `lowFuelReserve`, `coldStartRiskPct`. `workWindowAlerts` emits `TRAFFICABILITY` with enabling tool `manage_work_windows` / `install_tile`. Rock ingestion posts a `NOTICE` and sets `outOfService`/`readyTick`.
- **Ledger / NAV.** Rock damage posts 25,000¢ through the completion/settlement path; condition loss recomputes resale from the stable basis (`withRecomputedResale`), so NAV follows condition once per write.
- **Rejection / rollback.** An untrafficable field is refused by the work-window/scheduler gate unless `trafficOverride` is explicitly acknowledged; grounded machines cannot be bound; dry fuel tank pauses the order rather than wearing the machine.

## Best / worst

- **Best:** dry, trafficable field within tank range; neutral wear multiplier 1, 45 L/h from 700 L.
- **Worst:** mud (≥0.85 water → ×2.5 wear, +15% fuel), freeze (<2 °C → ×1.6 wear, +5% fuel, cold wearFactor 4), forced work (×1.5 wear, +10% fuel); rock ingestion 25,000¢ + 2 days down.

Back to the [pack index](README.md).
