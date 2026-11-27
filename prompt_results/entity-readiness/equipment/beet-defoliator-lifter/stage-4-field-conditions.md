# Stage 4 — Best and worst field conditions

**Stage verdict:** Partially functional (`BDL-004`, `BDL-007`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `3`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Mud ×2.5, frozen ×1.6, forced ×1.5 wear multipliers | `engine/machinery.ts#MUD_WEAR_MULTIPLIER:79`, `#FROZEN_WEAR_MULTIPLIER:81`, `#FORCED_WORK_WEAR_MULTIPLIER:89`, `#weatherWearMultiplier:95-118` | `source-verified` | Executed | Pass — live in `createMachinerySystem` |
| Cold-season wearFactor 2 vs in-season 0.5 | `engine/machinery.ts#COLD_WEAR_MULTIPLIER:83`; `engine/machinery-system.ts:181,218,232,249` | `source-verified` | Executed | Pass |
| Frozen-temperature derived from persisted soil or weather; water fraction from persisted soil | `engine/machinery-system.ts#workWeatherContext:97-140`; `engine/weather.ts#weatherForRunDay`; `engine/soil.ts#soilTrafficabilityReason` | `source-verified` | Executed | Pass |
| `machineGrounded` / `machineWorkRateFactor` use persisted condition | `engine/machinery.ts#machineGrounded:401-403`, `#GROUNDED_CONDITION:332`, `#machineWorkRateFactor:214-221`; used at `engine/scheduler/index.ts:600`, `machine-capability.ts:81-92` | `source-verified` | Effective | Pass |
| Trafficability gate and forced override with priced wear/fuel | `engine/scheduler/index.ts:549-565`; `WorkOrderEffectData.trafficOverride` in `engine/scheduler/work-orders.ts`; `engine/machinery.ts#terrainFuelUplift:121-140` | `source-verified` | Executed | Pass — forced work pays 1.5× wear and +10% fuel |
| Frost forecast reaches order creation with explicit override | `tools/registry-work-order-harvest.ts:232-273`; `engine/weather.ts#frostHarvestGate` | `source-verified` | Reachable | Pass |
| Stone class / bruise dockage reaches settlement | `engine/crop-completion.ts#applyHarvestCompletion:913-919`; `engine/crop-quality.ts#stoneBruiseDockagePct` | `source-verified` | Effective | Pass at settlement |
| Tare risk, stone class, frost risk and trafficability disclosed **before** commit in `buildObservation` | `engine/observe.ts#buildObservation`; `engine/observe-views.ts#fieldObservation` (trafficability/frost) — no sugar/tare/stone-band readout | `source-verified` | Observable | **Fail — `BDL-007` (Medium)** |
| 2.5 ac/h capacity under good vs worn conditions | rate not derived from catalog (stage 3) | `source-verified` | Effective | **Fail — `BDL-004`** |

## Full end-to-end trace

- **Public tool / exact schema:** `harvest_field` accepts `trafficOverride`, `frostOverride`, `forecastMinC`, `implementWidthM`, `speedKmh`; `get_field_status` / `get_observation` (action `status`/`get_observation`, phase `*`, generated schemas) are the agent's pre-commit reads; `get_machinery_status` reports condition/grounding.
- **Registration / availability predicate:** `fieldWorkToolEntries` and `observeToolEntries` single registrations; no machinery availability predicate; frost/override keys present in generated schemas (`input-schema-fallbacks.json#harvest_field`).
- **Handler:** `createHarvestWorkOrder` computes `frostHarvestGate` from seeded weather (`:238-254`) and refuses/flags before booking; scheduler re-checks trafficability on each active order.
- **Engine mutation:** order effectData carries `frostOverride`, `frostQualityRisk` and `trafficOverride`; field gets `frostRiskFlag`; wear stamps `mudWorkHours` and `weatherWearDeltaPct` on the worked machine.
- **Scheduler / Night caller:** `createMachinerySystem.run` builds per-order weather context and applies wear/hazard/fuel at each tick (`:159-260`); night pass adds cold exposure for tank-bearing machines (`:1064-1136`).
- **Persisted state + invariants:** `weatherWearMultiplier` reads `soil.waterMm`, `soil.temperatureC`, `soil.trafficabilityReason` and `effectData.trafficOverride` from state; no caller-supplied weather.
- **Observation / alert:** `buildObservation` exposes trafficability and `frostActive`, but **not** tare/sugar/stone risk band; mud and cold-start alerts exist (`observe-alerts.ts:921-950`).
- **Ledger / NAV settlement:** forced work posts extra fuel and wear through `postWorkOrderCosts`; stone dockage is applied to the harvested lot at settlement, not to a pre-commit readout.
- **Callers / rollback / duplicates / units:** frost refusal (`FROST_RISK`), trafficability refusal (`FIELD_NOT_TRAFFICABLE`) are non-destructive; multipliers unitless and bounded; no caller-controlled multiplier. Source-only.

## Finding references

- `BDL-004` — catalog rate dead (High).
- `BDL-007` — sugar/tare/clamp-day/frost-risk observability gap (Medium, stages 6/10).
