# Stage 4 — Best and worst field conditions

**Stage verdict:** Functional for physics; observability caveat (`PH2-010`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `17`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Mud ×2.5, frozen ×1.6, forced ×1.5 wear multipliers; cold-season wearFactor 2 vs 0.5 in season | `engine/machinery.ts#weatherWearMultiplier:95-118` (`MUD_WEAR_MULTIPLIER:79`, `FROZEN_WEAR_MULTIPLIER:81`, `FORCED_WORK_WEAR_MULTIPLIER:89`, `COLD_WEAR_MULTIPLIER:83`); `engine/machinery-system.ts:181-218` | `source-verified` | Effective | Pass |
| Persisted condition drives work rate and grounding | `engine/machinery.ts#machineWorkRateFactor:214-221`, `#machineGrounded:401-403`, `GROUNDED_CONDITION:332`; scheduler uses rate at `engine/scheduler/index.ts:598-602`; gate at `machine-capability.ts:74-92` | `source-verified` | Executed | Pass |
| Trafficability gate with override and priced forced work | `tools/registry-work-order-harvest.ts:72-74`; `engine/scheduler/index.ts:550-565,725-729`; `engine/soil.ts#isTrafficable`; `WorkOrderEffectData.trafficOverride` (`engine/scheduler/work-orders.ts:453-455`) | `source-verified` | Executed | Pass |
| Frost risk reaches order creation as a graded override, not a silent notice | `engine/weather.ts#frostHarvestGate:1203-...`; `tools/registry-work-order-harvest.ts:232-303` stamps `frostRiskFlag` and quality risk | `source-verified` | Effective | Pass |
| Stone load reaches settlement as quantity/value dockage and a cash damage bill | `engine/crop-completion.ts:915-919` (`stoneBruiseDockagePct`), `:921-949` (`soilGradingQualityFactor`), `:1305-1331` (seeded stone damage), `:1336-1347` (rock-ingestion bill) | `source-verified` | Effective | Partial — `PH2-005` (High): downtime no-op, condition unchanged |
| Pre-lift observation of trafficability, stone and frost | `engine/observe-views.ts:1282-1324` (`stoneLoad`, `trafficabilityReason`), `engine/observe-alerts.ts:876-882,940-945` (frost injury, mud hours), `engine/weather.ts#workWindowForDay` | `source-verified` | Observable | Pass for stone/frost/trafficability; no cure grade risk (`PH2-010`) |

## Full end-to-end trace

- **Public tool / exact schema:** `harvest_field` with `trafficOverride`, `frostOverride`, `forecastMinC` in generated closed schema (`input-schema-fallbacks.json#harvest_field`); `get_field_status` / `get_observation` (`observeToolEntries`, `phase='*'`).
- **Registration / availability predicate:** `fieldWorkToolEntries` / `observeToolEntries`; no machinery availability gate.
- **Handler:** `createHarvestWorkOrder` evaluates `frostHarvestGate` against seeded daily weather and refuses without override; trafficability refused at creation and re-checked each scheduler tick.
- **Engine mutation:** `effectData.frostQualityRisk`, `field.frostRiskFlag`, work-order `trafficOverride`; machinery condition/hours mutated by `applyMachineWear` with the weather context from `workWeatherContext` (`machinery-system.ts:174-180`).
- **Scheduler / Night caller:** night machinery pass computes weather from field id and order override (`machinery-system.ts:159-249`), applies wear and fuel uplift; scheduler uses `forcedWorkWeatherContext` at `:1563-1578`.
- **Persisted state + invariants:** condition 0..100 and non-negative resale checked in `invariants.ts:896-905`; mud hours/weather delta stored on `MachineState` (`machinery.ts:47-54`).
- **Observation / alert:** frost/mud/stone alerts above; `MACHINE_COLD_EXPOSURE` and `FUEL_GELLING_RISK` at night.
- **Ledger / NAV settlement:** stone damage posts `repairs` debit / `cash` credit; fuel/wear posted by scheduler; NAV falls with condition through `withRecomputedResale`.
- **Callers / rollback / duplicates / units:** `FIELD_NOT_TRAFFICABLE`, `FROST_RISK`, `CROP_NOT_MATURE` are non-destructive with disclosed requirements; no runtime probe.

## Finding references

- `PH2-005` — rock downtime no-op (High).
- `PH2-010` — cure/grade risk not observable (Medium).
