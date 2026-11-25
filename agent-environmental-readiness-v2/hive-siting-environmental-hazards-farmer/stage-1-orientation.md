# Stage 1 — Orientation

**Prompt requirement:** can the agent see candidate site scores, nearby hazards and sensitive neighbours via `get_apiary_quality`, `get_field_status` and alerts?

## What works

- `get_field_status` exposes field conditions (weather, trafficability, crop stage) and `get_apiary_quality` exposes each colony's `placement`, `healthPct`, `population`, `honeyKg`, `miteLevel`, `honeyGrade`, `splitReady` and `winterRisk` (`src/farmbench/tools/registry/foundation.ts:536-586`).
- `buildObservation.ApiaryObservation` adds `sitingHazardFactor` and `driftExposureFactor` per colony (`src/farmbench/engine/observe.ts:264-293`; `observe-views.ts:1467-1472`), and `apiaryAlerts` emits `apiary:siting` with the percentage honey/value loss and `manage_bees action:reposition` guidance (`bees.ts:655-663`). `apiary:water`/`apiary:health` and HIVE_WATER_HAZARD / HIVE_STOCK_HAZARD notices also fire (`bees.ts:619-627,1004-1017`).
- Sensitive neighbours are a first-class state and exposed through `get_community_standing`-style reads; `nearestSensitiveNeighbour` is used by the siting settlement (`community.ts:331-347`; `bees.ts:835-843`).
- Schema keys `siteKind`, `site`, `fieldId`, `standPlanId`, `standId`, `waterCheckPassed`, `distanceKm`, `nightMove`, `forageTarget` are expressible (`input-schema-fallbacks.ts:34-40,346-478`), so the placement briefing is callable.

## What is broken / missing for an AI agent

- **There is no pre-placement scoring tool.** `assessHiveSiting` is a pure engine helper called only from `createApiarySystem` (`bees.ts:837-843`); it is not registered as a tool, and no observation field reports a *candidate* score. The agent sees `sitingHazardFactor` only after a colony is already on the site.
- `get_apiary_quality` does not expose `sitingHazardFactor`/`driftExposureFactor` even though `buildObservation` does; an agent using the named quality tool cannot see site risk at all.
- No tool lists candidate sites (stock route, water point, sprayer turn) with distances or hazard codes; the agent must guess `siteKind` strings.
- `nearestSensitiveNeighbour` affects siting only through `assessHiveSiting`'s `neighbourDistanceKm` for sprayer-route proximity (`apiary-quality.ts:625-628,657-658`); the raw neighbour result is not joined into a site score the agent can read.

## How to fix

1. Add an `assess_hive_siting` tool that accepts `siteKind`, `fieldId`/`distanceKm` and returns the full `HiveSitingAssessment` (`code`, `colonyHealthPerDay`, `hazardFactor`, `driftExposureFactor`, `note`) plus the nearest sensitive neighbour.
2. Mirror `sitingHazardFactor`/`driftExposureFactor` into `apiaryQuality()` (`foundation.ts:540-585`).
3. Add candidate-site rows to `get_field_status` or a new `get_siting_risks` read so scoring happens before commitment.
