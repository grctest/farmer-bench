# Stage 07 — Storm, flood and weather damage (generator)

**Intent.** Storm/flood damage the generator through condition gates; grid-outage response is live.

| Gate | Current source | Result |
|---|---|---|
| Storm damage authority | `applyStructureWeatherDamage` (751-866), cap 40, accepts `assetIds` | Pass in isolation |
| Live storm caller | `events.ts` 621-635 omits ids/field; asset loop untouched; `STRUCTURE_DAMAGE_EVENT_IDS` uncalled | F-02 |
| Grid-outage storm | `events.ts` 594-620 -> `reportStormGridOutage` (`power-system.ts` 309-319) -> `reportGridOutage` — live and notice `STORM_GRID_OUTAGE` mapped to `report_grid_outage` | Pass |
| Flood caller | `events.ts` 650 -> `applyFloodAssetExposure`, cap 15 — reaches generator | Pass |
| Protection tool | `protect_flood_assets` rejects asset ids (745-756) | F-05 |
| NAV | damaged condition feeds single NAV bucket | Pass |

**Evidence matrix:** storm cap [source-verified Pass]; storm damage caller omission [source-verified F-02]; grid-outage caller [source-verified Pass]; flood [source-verified Pass]; protection rejection [source-verified F-05].

**Findings:** F-02 (High), F-05 (Medium). Note the grid-outage seam is distinct from asset storm damage: an outage is live, but the generator asset itself never loses condition from storms. **Regression:** + storm outage -> grid down and generator carries load (post-F-G1 setup); - replayed event no second damage; unknown protection id `UNKNOWN_ASSET`.
