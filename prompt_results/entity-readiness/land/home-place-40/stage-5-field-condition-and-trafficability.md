# Stage 5 — Field condition and trafficability

**Verdict: Functional at source level (runtime not re-probed).**
Trafficability, water stress, erosion/runoff, frost-pocket/hail microclimate and the weather flux are live and published. Work booking checks the live soil state.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` and WFPS ceiling | `src/farmbench/engine/soil.ts:404-413` | source-verified |
| `soilTrafficabilityReason` → `'frozen' | 'saturated' | 'trafficable'`; `isTrafficable` | `soil.ts:466-477,684-686` | source-verified |
| `waterStress` live path | `soil.ts:673-681`; called by `observability.ts:956`, `automation.ts:620`, `agronomy.ts:1982`, `spatial-nutrients-spray-health.ts:485` | source-verified |
| `updateSoilWithFlux` applies water/N/P/K, tile drainage, ponding, temperature | `soil.ts:521-666`; called from `agronomy-field-weather.ts:313` | source-verified |
| `erosionLossKgHaPerYear` | `soil.ts:1246-1261`; called `agronomy.ts:1541` | source-verified |
| `phosphorusPotassiumRunoffKgHa` | `soil.ts:1435-1485`; called `observe-views.ts:5622` (and via `runoffForField`) | source-verified |
| Trafficability read before work | `registry-work-order-planting.ts:921,1901` (`soilTrafficBlock`); `registry-work-orders.ts:1100`; `machinery/hire-contractor.ts:350`; `machinery-system.ts:207` | source-verified |
| Frost-pocket / hail microclimate | `weather.ts:806-943` (`microclimateForIdentity`); field carries `microclimate` at opening (`scenario.ts:716`); `agronomy.ts:1829-1831` applies `hailRiskMultiplier`; `observability.ts:941` publishes frost projection; `get_field_microclimate` at `observability.ts:2531` | source-verified |
| `get_field_status` publishes condition | `observability.ts:580-705` (soil water, temp, compaction, trafficabilityReason, erosion, WFPS, tile status) | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public reads | `get_field_status`, `get_field_microclimate`, `get_drainage_status`, `get_erosion_status`, `get_nutrient_status` |
| Public writes | field-work order creation (`plant_field`, `spray_field`, etc.), `till`, `install_tile`, `irrigate_field` |
| Engine | `updateSoilWithFlux`, `isTrafficable`, `soilTrafficabilityReason`, `erosionLossKgHaPerYear`, `phosphorusPotassiumRunoffKgHa`, `microclimateForIdentity` |
| Scheduler/Night | agronomy tick per phase; `machinery-system` prices mud wear/fuel; `observe`/`get_field_status` read the same state |
| Persisted state | `field.soil`, `field.trafficable`, `field.trafficOverride`, `field.compaction`, `field.erosionLossKgHa`, `field.microclimate` |
| Invariants | soil water bounds (`assertSoilState`), field chemical state bounds (`invariants.ts#assertFieldChemicalState`) |
| Observation | `trafficabilityReason`, `waterFilledPoreSpace`, `erosionLossKgHa`/`soilLostKgHa` with `notPublished` markers, `predictedMaturityDay`, `frostRisk`, `hailDamagePct` |
| Ledger/NAV | No direct ledger posting; erosion writes `field.erosionLossKgHa` and can debit soil via `applyErosionSoilDebit` |

## Findings

- No dead trafficability or microclimate path found.
- **HP-12 (Low): "crusted" is not a trafficability reason.** `soilTrafficabilityReason` has only `frozen`/`saturated`/`trafficable`; crusting is modelled as a separate stand option (`crustLossPct`) rather than blocking traffic. The prompt's "best/worst" copy overstates the gate. Fix (documentation): list crusting under field-condition quality, not trafficability. Regression: a crusted but dry field remains trafficable and publishes `crustLossPct`.
