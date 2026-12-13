# Stage 8 - Winter, cold and storm exposure

Verdict: **Partially functional** (source-verified). Finding GD-07 (weather path).

## Claim under test

Cold and storms change drying and damage the asset. Ambient temperature and humidity reach `aerationEquilibriumMoisturePct` and `estimateDrying`; `applyStructureWeatherDamage` and `protectAssetsFromFlood` reach the dryer and its site through live callers; a freeze or storm is observable with a recoverable path; a winter batch is not assumed to behave like a summer batch; an exposed unprotected dryer loses condition or functionality.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Ambient weather | `storageAirForDay` (storage-logistics.ts 300-330) from seeded weather feeds `aerationEquilibriumMoisturePct`; caller air overrides are ignored and echoed | source-verified |
| Storm / flood | `applyStructureWeatherDamage` (`infrastructure-assets.ts`, caller `events.ts` 1190-1204) targets `state.structures` and infrastructure assets; `protectAssetsFromFlood` 1680-1745 targets machines, structures and infrastructure assets. `state.dryer` is none of those. | source-verified |
| Observability | Structure storm notice exists; no dryer-specific freeze/storm notice | source-verified |
| Winter drying | Equilibrium moisture rises on cold, humid air, so aeration targets differ by season; the burner temperature is independent of ambient | source-verified |

## Notes

The weather path reaches drying *decisions* (equilibrium moisture, wet-holding risk) but not the dryer *asset*: a storm cannot damage `state.dryer` and flood protection cannot cover it, because it is a standalone field with no structure/asset record. That is part of GD-07 (no durable asset integration). A recoverable path exists only for the lot (dry it, sell it, protect it in a bin), not for the dryer.

Fix: register the dryer as an infrastructure asset (or include `state.dryer` in the storm/flood target set) so exposure, protection, inspection and repair use the same path as other fixed assets.
