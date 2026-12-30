# 07 — Storm, flood and weather damage

## Scope

Verify storm damage is capped at 40% and flood exposure at 15%, driven by `STRUCTURE_DAMAGE_EVENT_IDS`, and that a damaged lane writes the same `conditionPct`/failure state that the block, drainage and NAV gates read.

## Evidence matrix

| Gate | Source | Cap | Event wiring | Persisted state | Same condition gate | Status | Evidence |
|---|---|---|---|---|---|---|---|
| Storm damage event ids | `STRUCTURE_DAMAGE_EVENT_IDS` = fire, hail, derecho, blizzard, winter_storm | — | `events.ts` line 1184 checks `STRUCTURE_DAMAGE_EVENT_IDS` (and `STORM_DAMAGE_EVENT_IDS`) | — | — | **pass** | source-verified |
| Storm damage | `applyStructureWeatherDamage` line 1495 | `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` → `damagePct = round(min(40, severity×40))` | `eventIds` from `events.ts` line 1176: `assetIds = all infrastructure asset ids` | per asset: `conditionPct −= assetDamagePct`, `stormDamagePct` accumulated, `lastStormDamageEventId` dedupe, `failedAssetStamp` when condition ≤ 20 | yes — same `failed`/`conditionPct` fields | **pass** | source-verified |
| Flood exposure | `applyFloodAssetExposure` line 1940 | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (+ `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT = 10` when drainage failed) | `events.ts` lines 1210–1225 (active overdue flood, Night) | same condition fields + `failedAssetStamp` | yes | **pass** | source-verified |
| Flood protection | `protect_flood_assets` → `protectAssetsFromFlood` | — | `infrastructure.ts` line 925; admits infrastructure asset ids | clears `floodProtected` after one exposure night | — | **pass** | source-verified |
| Derate propagation | `applyInfrastructureServiceDerates` | — | after asset damage | `field.drainage.assetServiceFactor` updated | yes | **pass** | source-verified |
| Notice | `STRUCTURE_STORM_DAMAGE` message line 1630 | — | — | `writeDownCents` counts structures only | — | **FAIL** — LANE-08 | source-verified |

## Trace

1. `events.ts` (Night phase) iterates triggered events; for any id in `STRUCTURE_DAMAGE_EVENT_IDS` or `STORM_DAMAGE_EVENT_IDS` it calls `applyStructureWeatherDamage` with `assetIds = exposedInfrastructureAssetIds` (every registered asset) and `severity = eventSeverityMagnitude(event)`.
2. `applyStructureWeatherDamage` clamps severity to `[0,1]`, computes `damagePct = round(min(40, severity × 40))`, and for each targeted asset not already stamped with the event id lowers `conditionPct` by `damagePct` (hail may be scaled by `hailSwathIntensity`), increments `stormDamagePct`, and applies `failedAssetStamp` (promotes to failed when `conditionPct <= 20`).
3. `applyFloodAssetExposure` runs at Night when a flood event is active and open; it caps at `15` (+10 runoff), skips protected assets (clearing the protection stamp), stamps `lastFloodDamageEventId`, and promotes to failed at ≤ 20.
4. Both call `applyInfrastructureServiceDerates`, so a damaged lane feeds the same `conditionPct`/`failed` fields used by the block, drainage factor and NAV — no parallel book.
5. Observation: `projectAssetWatch` and `projectInfrastructureView` publish `conditionPct`, `stormDamagePct`, `floodProtected*`. The notice's `writeDownCents` omits the asset write-down (LANE-08).

## Findings

- **LANE-08 (Medium):** the storm notice's `writeDownCents` excludes infrastructure asset loss.
- Otherwise complete: caps, event ids, dedupe stamps and failure promotion all present.

## Verdict

- **Fully functional** for damage mechanism and caps; one Low/Medium notice-accounting gap.
- Evidence class: `source-verified`; `runtime-probed`: none.
