# Stage 7 — Storm, flood and weather damage

Weather damage must be capped, feed the same condition/service book, and not create a parallel damage record.

## Verdict

**Partially functional.** Storm and flood damage reduce the pump's `conditionPct` through the same asset array (one book), and the caps are present. But weather damage never sets `failed`, so the failure notices and repair-tool gate do not fire even at condition 0; only NAV and stock water respond.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| Damage-event authority `STRUCTURE_DAMAGE_EVENT_IDS = fire, hail, derecho, blizzard, winter_storm` | `src/farmbench/engine/infrastructure-assets.ts:113-119` | source-verified |
| Storm cap 40% and flood cap 15% are module-private constants | `src/farmbench/engine/infrastructure-assets.ts:122,125` | source-verified |
| Event system passes every infrastructure asset id to `applyStructureWeatherDamage` | `src/farmbench/engine/events.ts:1171-1189` | source-verified |
| Asset storm damage is per-event stamped (`lastStormDamageEventId`) and capped | `src/farmbench/engine/infrastructure-assets.ts:1289-1330` (cap 1315-1320) | source-verified |
| Flood exposure damages assets, consumes protection, per-event stamped | `src/farmbench/engine/infrastructure-assets.ts:1756-1787` | source-verified |
| Weather/flood damage changes only `conditionPct` (plus storm stamps); it never sets `failed` | `src/farmbench/engine/infrastructure-assets.ts:1321-1329,1777-1786` | source-verified |
| Drainage service derates are reapplied after damage | `src/farmbench/engine/infrastructure-assets.ts:1335,1799` | source-verified |

## Trace

- **Public tool/action:** event-driven, no direct tool; `protect_flood_assets` is the mitigation.
- **Registration/availability predicate:** asset exists.
- **Handler:** `applyStructureWeatherDamage`, `applyFloodAssetExposure`.
- **Engine mutation:** asset condition, storm/flood stamps.
- **Scheduler/Night caller:** `events` system (`src/farmbench/engine/events.ts:1174-1218`).
- **Persisted state/invariants:** condition bounded by `assertInfrastructureState`.
- **Observation/alert:** `STRUCTURE_STORM_DAMAGE`, `FLOOD_ASSET_DAMAGE` notices.
- **Ledger/NAV settlement:** NAV falls through `infrastructureAssetNavValueCents`.
- **Exact symbols:** `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `STRUCTURE_DAMAGE_EVENT_IDS`.
- **Evidence class:** source-verified.

## Notes

- The caps are behavioural but not exported, so external consumers/tests cannot import the named authority (finding P-08).
- Because `failed` is not promoted at condition 0, `infrastructureBlocksField`/pump order gates still pass for a fully flooded pump.
