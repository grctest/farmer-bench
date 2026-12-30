# 01 — Orientation

## Scope

Can an agent, before and after placing hives, see candidate site scores, nearby hazards and sensitive neighbours using `get_apiary_quality`, `get_field_status`, observation and alerts?

## Design intent

- `lat.md/community-welfare.md` — standing, sensitive neighbours and drift complaints; `nearestSensitiveNeighbour` targets the affected neighbour.
- `lat.md/weather.md` — `driftSetbackDistanceM`, `driftDepositionFactor` and field-level drift exposure feed the field view.
- `lat.md/livestock.md` — `apiaryObservationProjection` derives siting, forage, bloom, mite and winter-risk evidence for observation and `get_apiary_quality`.
- Tool schemas are closed (`lat.md/tools.md`); a tool without an explicit `inputSchema` is generated from the fallback argument table.

## Source map

- `src/farmbench/tools/registry/quotes.ts#assessHiveSitingTool` — the only pre-placement siting scorer.
- `src/farmbench/tools/registry/foundation.ts#apiaryQuality` — `get_apiary_quality` payload.
- `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/observe-views.ts#projectApiaryBlocks` — observation rows and `driftGeometry`.
- `src/farmbench/engine/observe-views.ts#driftGeometryReadout` — field-level drift geometry.
- `src/farmbench/engine/community.ts#nearestSensitiveNeighbour` — sensitive neighbour selection.

## What works (runtime-probed, seed 1)

- `get_apiary_quality` returns `colonies: []` on a fresh farm, and a full colony row once established (placement, `sitingHazardFactor`, `driftExposureFactor`, `forageIndex`, `winterRisk`, `splitReady`, …).
- `get_field_status` publishes `driftGeometry` (`windMs`, `bufferM`, `setbackM`, `nearestTargetDistanceM`, `depositionFactor`, `windTowardSensitive`) and `nectarWindow`; `get_observation` adds field-level `driftGeometry` and, after a hazard tick, an apiary row with `sitingHazardFactor` plus a `siting` alert naming the remedy (`manage_bees action:reposition to yard or near_bloom`).
- `assess_hive_siting {}` returns the `yard` baseline and the nearest sensitive neighbour (`neighbour-creek`, `water_body`, 0.4 km).
- `nearestSensitiveNeighbour` returns the closest exposed neighbour of kind `beekeeper`, `water_body`, `town` or `sensitiveCrop`.

## What is broken or missing for an AI agent

1. **[High] `assess_hive_siting` rejects every site argument.** The handler reads `siteKind`/`site_kind` and `neighbourDistanceKm`/`distanceKm`, but the tool has no explicit `inputSchema` and `assess_hive_siting` has no entry in `src/farmbench/tools/input-schema-fallbacks.json`. The generated schema advertises only unrelated fallback keys, so `{siteKind: 'spray_adjacent'}` and `{siteKind, neighbourDistanceKm}` both return `VALIDATION_ERROR: must NOT have additional properties`. The only pre-placement siting tool can therefore only ever answer for `yard`.
2. **[Medium] No candidate-site scores in observation before placement.** On a fresh farm there is no apiary section and no `siting` opportunity; the agent cannot compare `yard` / `near_bloom` / `spray_adjacent` / `stock_route` / `water_point` without the blocked tool.
3. **[Medium] `get_field_status` has no hive-siting readout.** It has drift geometry and `nectarWindow`, but no stock-route/water-point hazard, no nearest-neighbour distance, and no candidate siting score.
4. **[Low] Post-placement readout omits the site kind and the `SITING_*` code.** Observation publishes only the numeric `sitingHazardFactor`; the agent must infer the cause from an alert string. `get_apiary_quality` likewise exposes `placement` but not `siteKind`. There is also no pre-tick readout: hazard is visible only after the next tick settles it.

## Fix

- Add an explicit `inputSchema` to `assessHiveSitingTool` in `src/farmbench/tools/registry/quotes.ts` (enum `HIVE_SITE_KINDS` for `siteKind`/`site_kind`, number `neighbourDistanceKm`/`distanceKm`) — or add `assess_hive_siting` to `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.json` and regenerate the fallbacks. Pin with a dispatcher test.
- Surface the per-candidate `HiveSitingAssessment` (code, hazard factor, health/day, note) in `get_apiary_quality` or a dedicated read, and include a `siting` section for candidates in `buildObservation`.
- Add `siteKind` and `sitingCode` to the `ApiaryObservation` row (`src/farmbench/engine/observe.ts`), and publish the hazard before the tick in `get_apiary_quality` by calling `assessHiveSiting` against the seam rather than waiting for `entry.sitingHazardFactor`.
