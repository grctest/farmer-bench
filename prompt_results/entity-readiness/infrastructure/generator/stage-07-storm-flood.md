# Stage 7 — Storm, flood and weather damage

Weather damage must be capped and must feed the same condition book the service gate reads.

## Verdict

**Fully functional for generator consequence (unlike the pump).** Storm/flood reduce the asset `conditionPct`; `generatorInfrastructureFactor` treats condition ≤20 as failed for power, so weather damage does disable backup power through the same book, even though the `failed` flag is not set.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| Damage event authority includes fire/hail/derecho/blizzard/winter_storm | `src/farmbench/engine/infrastructure-assets.ts:113-119` | source-verified |
| Storm cap 40%, flood cap 15% (private constants) | `src/farmbench/engine/infrastructure-assets.ts:122,125` | source-verified |
| Events pass asset ids to structure damage | `src/farmbench/engine/events.ts:1171-1189` | source-verified |
| Asset condition is reduced with per-event stamps | `src/farmbench/engine/infrastructure-assets.ts:1289-1330` | source-verified |
| Flood reduces condition and consumes protection | `src/farmbench/engine/infrastructure-assets.ts:1756-1787` | source-verified |
| Weather damage does not set `failed` | `src/farmbench/engine/infrastructure-assets.ts:1321-1329,1777-1786` | source-verified |
| Power gate uses condition ≤20 as failed | `src/farmbench/engine/power-system.ts:125-130` | source-verified |

## Trace

- **Public tool/action:** event-driven; `protect_flood_assets` mitigation.
- **Registration/availability predicate:** asset exists.
- **Handler:** `applyStructureWeatherDamage`, `applyFloodAssetExposure`.
- **Engine mutation:** condition + storm/flood stamps.
- **Scheduler/Night caller:** `events` system.
- **Persisted state/invariants:** condition bounded.
- **Observation/alert:** `STRUCTURE_STORM_DAMAGE`, `FLOOD_ASSET_DAMAGE`.
- **Ledger/NAV settlement:** NAV via condition.
- **Exact symbols:** `applyStructureWeatherDamage`, `applyFloodAssetExposure`.
- **Evidence class:** source-verified.

## Notes

Because the power gate reads condition directly, a storm-damaged generator below 20% stops backup power. The pump order gates, by contrast, do not read condition (pump P-01/P-10). The caps remain private (finding G-08).
