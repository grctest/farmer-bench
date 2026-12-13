# Stage 3 - Best and worst conditions

Verdict: **Fully functional** (source-verified).

## Claim under test

Best is moderate ambient temperature/humidity, a clean lot within the mixing spread, and slow heat below 60 C to the safe band. Worst is a wet warm lot held too long, an overheated batch, or damp humid weather raising equilibrium moisture. `estimateDrying`, `safeStorageMoisture`, `aerationEquilibriumMoisturePct` and `heatDamageShare` must consume real weather and lot state; `advanceWetHoldingClocks` must punish delay; `buildObservation` must publish incoming moisture, ambient conditions and the next tool.

## Trace

| Condition | Live path | Class |
|---|---|---|
| Wet holding | `advanceWetHoldingClocks` (`storage-logistics.ts` 809+) every phase from `market-system.ts` 531; `WET_HOLDING_LIMIT` notice | source-verified |
| Wet-bin spoilage | `wetBinSpoilageBu` at Night (market-system.ts 690-700), heating loss, prep multiplier | source-verified |
| Ambient equilibrium | `aerationEquilibriumMoisturePct` (`drying.ts` 1193+) from air temperature and humidity; `storageAirForDay` uses seeded weather and ignores caller overrides (`storage-logistics.ts` 300-330) | source-verified |
| Heat damage | `#heatDamageShare` 1937-1955: zero at/below 60 C, rising above; `#cropHeatDamageShare` 1960+ uses 35 C for dry bean | source-verified |
| Safe moisture | `#safeStorageMoisture` 404-410 is a boolean ceiling check (not a moisture value), used by `clearWetClockIfDry` and the destination gate | source-verified |
| Observation | `StorageObservation` (`observe.ts` 1569-1630): lot moisture, wetHoldingHours, mycotoxinRiskIndex, siloHeatingRisk, nextDaySpoilagePct, sampleGradeSuspected, maxDryingAirTempC for beans, enabling tool | source-verified |

## Notes

- A batch with a caller-supplied air temperature still cannot bypass the ceiling: `effectiveDryingAirTempC` reads persisted dryer state and clamps 0-120, and `dry_batch` echoes `dryingTempC` as ignored.
- Ambient weather changes equilibrium moisture and fungal/heat risk; it does not change the dryer's burner temperature, which is a persisted setting (GD-07 for the asset path).
