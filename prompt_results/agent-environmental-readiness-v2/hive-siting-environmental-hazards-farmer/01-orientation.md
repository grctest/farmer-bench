# Stage 1 - Orientation

Question: can the agent see candidate site scores, nearby hazards and sensitive neighbours before it places hives?

Evidence class: source-verified. Runtime: not re-probed.

## What the agent can call

| Surface | Where | What it returns |
|---|---|---|
| `get_apiary_quality` | `src/farmbench/tools/registry/foundation.ts:133` (entry), handler `src/farmbench/tools/registry/foundation.ts:757-880` | Per colony: honey grade, buyer standing, extraction labour, health/population/honey, `sitingHazardFactor` (line 866), `driftExposureFactor` recomputed from placement and nearest target (lines 867-870), `geographyBasis`, forage index, winter risk. |
| `assess_hive_siting` | `src/farmbench/tools/registry/quotes.ts:1164-1196` | Full `HiveSitingAssessment` for one candidate site kind plus `nearestSensitiveNeighbour`. |
| `get_observation` apiary alerts | `src/farmbench/engine/observe-views.ts:4414` -> `src/farmbench/engine/bees.ts:854-935` | Alerts for dead/weak/water-stressed/mite/smoke colonies and a siting alert when `sitingHazardFactor > 0` (`src/farmbench/engine/bees.ts:913-921`). |
| `get_drift_risk` | `src/farmbench/tools/registry/community.ts:1862-1928` | Continuous drift-complaint risk, spray drift decision, water setback gate (line 1912), neighbour report. |
| `get_field_status` | `src/farmbench/tools/registry/observability.ts:500` | Crop pollination hive need/shortfall (lines 2050-2054); it does not report hive-siting hazards. |

`get_apiary_quality` and `assess_hive_siting` are always offered (no `prerequisite` on either entry), so an agent with no livestock can still assess a site. `manage_bees` itself is phase `M/A/E` (`src/farmbench/tools/livestock/apiary.ts:44-52`).

## What works

- The pre-placement assessment exists and names the hazard: `assess_hive_siting` returns `code`, `colonyHealthPerDay`, `herdHealthPerDay`, `hazardFactor`, `driftExposureFactor` and `neighbourDistanceKm` (`src/farmbench/tools/registry/quotes.ts:1183-1192`, from `src/farmbench/engine/apiary-quality.ts:750-802`).
- It names the nearest sensitive neighbour and defaults the distance from state: `nearestSensitiveNeighbour(state)` at `src/farmbench/tools/registry/quotes.ts:1177`, default `sensitive?.distanceKm ?? 5` (lines 1178-1182).
- The observation alert for a hazardous site exists (`src/farmbench/engine/bees.ts:913-921`) and the apiary row publishes `driftGeometry` with placement, nearest target distance, exposure factor and basis (`src/farmbench/engine/observe-views.ts:3722-3737`).

## What is broken or missing for an agent

1. **The alert only fires after a hazard was persisted.** The alert reads `entry.sitingHazardFactor`, which the apiary tick writes from the seam (`src/farmbench/engine/bees.ts:1528`). A fresh `place` writes no seam kind (see [04-placement-relocation.md](04-placement-relocation.md), HS-01), so after placing at a hazardous site the agent sees no siting alert and `sitingHazardFactor` stays undefined.
2. **No siting code in any readout.** `get_apiary_quality` and the observation publish only the numeric factor; `SITING_STOCK_HAZARD`, `SITING_WATER_HAZARD` and `SITING_SPRAYER_ROUTE` appear only in the `assess_hive_siting` result and in the internal notice codes. An agent reading state cannot tell which hazard it is facing (HS-09).
3. **`assess_hive_siting` accepts `site` and ignores it.** The handler reads `siteKind`/`site_kind` only (`src/farmbench/tools/registry/quotes.ts:1176`); `site` is part of the shared provider vocabulary (`COMMON_TOOL_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts`, literal `'site'` entry). An agent that passes `site: 'stock_route'` (the key used by `manage_bees place`) gets a silent `SITING_OK` for `yard` (HS-03).
4. **Unknown site kinds are not rejected.** `assessHiveSiting` falls through to `SITING_OK` for any string that is not one of the four hazard kinds (`src/farmbench/engine/apiary-quality.ts:792-801`); the tool does not validate against `HIVE_SITE_CONSTRAINTS` (`src/farmbench/engine/apiary-quality.ts:655-661`). A typo (`stock-route`) is silently a safe site.
5. **Neighbour distance disagrees between the tool and the tick.** With no sensitive neighbour the tool assumes 5 km (`src/farmbench/tools/registry/quotes.ts:1181`) while the tick passes no distance and `neighbourProximity(undefined)` returns 1 (`src/farmbench/engine/apiary-quality.ts:804-812`) - the same site is scored 5x differently (HS-07).

## Fixes

- In `src/farmbench/tools/registry/quotes.ts:1176`, read `site` as a last alias (`stringArgAny(input, 'siteKind', 'site_kind', 'site')`) and validate the value against `HIVE_SITE_CONSTRAINTS`, returning `VALIDATION_ERROR` with `allowed` on an unknown kind.
- Publish the assessment `code` on the apiary observation row and in `get_apiary_quality` (e.g. `sitingCode`), derived from the seam kind, so the hazard is identifiable without the quote tool.
- Make `neighbourProximity` treat an absent distance the same way in both paths (either default 5 km in `assessHiveSiting` or pass `nearestNeighbour?.distanceKm` unchanged and document 0 km as maximum hazard).
- After fixing HS-01, the existing alert becomes reachable from the first placement.
