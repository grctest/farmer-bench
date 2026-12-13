# Stage 6 - Wear, service and breakdown

Verdict: **Partially functional** (source-verified). Findings FS-01, FS-02.

## Claim under test

Both utilities age and can fail: pumps, lines, tank seals, trough heaters. Condition decays from use and weather; `applyStructureWeatherDamage` reaches the tank and water system through live callers; a failed water system actually stops stock water rather than showing a label; service actions are reachable with cost and time; a failed utility is observable with a specific code.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Condition | Both structures carry `condition` (scenario.ts 149, 157), lowered by storm/flood (`applyStructureWeatherDamage`, live at `events.ts` 1190-1204) and restored by `repair_structure` | source-verified |
| Water failure | `waterSystemStatus` (`water-operations.ts` 272-320): `failed = structure.condition <= 0 || pumpServiceFactor <= 0`; `supplyL = 0` when failed; herd tick and watering gate read it | source-verified |
| Pump factor | `infrastructureKindFactor(state,'pump')` from a failed pump asset | source-verified |
| Fuel tank condition | Not read by `refuel` or `deliverDueFuel` - capacity is the constant (FS-01) | source-verified |
| Observability | Structure-damage notice, `get_structure_status`, water status readout | source-verified |
| Service | `repair_structure` for structures; `repair_infrastructure_asset` for pumps | source-verified |

## FS-02 (Medium): water-system failure threshold disagrees with the shared structure threshold

`waterSystemStatus` treats the water structure as failed only at `condition <= 0`, while `structureProvidesService` (`infrastructure-assets.ts` 1182-1186) treats anything at or below `STRUCTURE_FAILED_CONDITION_PCT` (20, `infrastructure-service.ts` 33) as failed. A water system at condition 10 is failed for every other consumer (e.g. barn housing) yet still supplies `reserve * (1-freeze) * pumpFactor` litres. The prompt's "failed water system actually stops stock water" is only true at exactly zero.

Fix: use `structureProvidesService(structure)` (or scale supply by `condition / 100`) in `waterSystemStatus`, and publish the same failure state to observations. Positive regression: condition 10 yields zero supply and a refusal. Negative: condition 50 supplies normally.

## Notes

- FS-01: a zero-condition fuel tank still supplies and accepts fuel because its condition is never consulted.
- Weather is the only condition-decay source; there is no use-based wear on either utility.
