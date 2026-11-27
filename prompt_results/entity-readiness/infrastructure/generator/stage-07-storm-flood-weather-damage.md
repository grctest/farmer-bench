# Stage 07 — Storm, flood and weather damage — generator

**Verdict: Partial (source-verified).** Flood damage reaches the asset; storm damage does not, because the live caller passes no asset ids.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Storm mutator supports `assetIds`, cap 40 | source-verified | infrastructure-assets.ts:751-866 |
| Flood mutator hits all assets, cap 15 | source-verified | infrastructure-assets.ts:1142-1290 |
| Live storm caller passes no asset ids | source-verified | events.ts:609-623 |
| Live flood caller exists | source-verified | events.ts:624-644 |
| `STRUCTURE_DAMAGE_EVENT_IDS` has no live caller | source-verified | definition at infrastructure-assets.ts:92-98 only |
| `protect_flood_assets` rejects infrastructure ids | source-verified | infrastructure.ts:745-756 |

## Trace

- `applyStructureWeatherDamage` accepts `assetIds` and damages infrastructure assets by `damagePct = round(min(40, severity*40))` (:773-778, :807-831), with per-event id stamping (:821). But `events.ts:611-616` calls it with `{eventId, severity, clock, seed}` only — no `assetIds`/`fieldId` — so with `input.assetIds === undefined` and `input.fieldId === undefined` every asset is returned untouched (:811-817). Storm damage cannot reach this generator asset (F-02).
- `applyStructureWeatherDamage` is reached for `STORM_DAMAGE_EVENT_IDS` (events.ts:73-77: storm, derecho, hail, blizzard, winter_storm, wind); the exported `STRUCTURE_DAMAGE_EVENT_IDS` (fire, hail, derecho, blizzard, winter_storm) is stale/unused. Fire is handled separately by writing `state.structures` condition directly.
- `applyFloodAssetExposure` maps ALL infrastructure assets (no id filter), caps loss at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15`, consumes protection stamps and dedupes per event id (:1215-1245). It is live at events.ts:638-643 for an active, overdue flood. Flood therefore does change this asset's condition.
- `protectAssetsFromFlood` *can* stamp infrastructure assets (infrastructure-assets.ts:1106-1116), but the `protect_flood_assets` tool's `knownIds` set includes only structures and machines (infrastructure.ts:745-748), so an agent passing a generator asset id gets `UNKNOWN_ASSET` (F-05).

A damaged asset feeds the same condition/failure gates (F-02 means storm simply never triggers them; flood does).
