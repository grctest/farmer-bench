# Findings and fixes — hive-siting-environmental-hazards farmer (re-run vs current source)

Severity order High → Medium → Low. Evidence labels: [S] source-verified, [R] runtime-probed, [C] committed-artifact.

## F41-01 — High — No profitable fixed-seed hazard-aware siting season
**[C]** `docs/reference/scripted-year-baseline.json` seeds 1–3 all `profitable:false`. **[S]** `lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:13-19` has no siting lens.
**Fix:** publish a careful/control `hive_siting` season with NAV/profit, mortality and honey deltas.

## F41-02 — Medium (PARTIALLY RESOLVED — reposition path fixed, placement path not)
**[S]** The older claim "`manageBeesPlace`/`manageBeesReposition` set placement but omit `siteKind`" is **fixed for reposition**: `registry-livestock-bees-actions.ts:1140,1249` now sets `siteKind: site`. It still reproduces for **placement**: `manageBeesPlace:168-187` sets `placement: site` but builds its seam patch from `briefing.seam`/`seamFromPlan` without `siteKind`, and `upsertApiarySeam` (`registry-apiary-upkeep.ts:96-111`) merges over the prior seam. `bees.ts:980-987` then reads the stale `seam.siteKind` for siting assessment.
**Fix:** overwrite/clear `siteKind` to the new placement on every `manageBeesPlace` when the caller does not supply one (mirroring the reposition fix).

## F41-03 — Medium — Stock/water hazards ignore neighbour proximity
**[S]** `assessHiveSiting:679-682` computes `proximity` from `neighbourDistanceKm`, but only `spray_adjacent` applies it (`:711-712`). **[R]** stock `hazardFactor` 0.25 flat and water 0.2 flat regardless of distance; spray at 0.5 km → drift 0.9/hazard 0.135, at 5 km → drift 0.2/hazard 0.03.
**Fix:** apply `proximity` to the stock and water hazard factors too.

## F41-04 — Low — Current hazard not in `get_apiary_quality`
**[S]** `foundation.ts#apiaryQuality:609-663` omits `sitingHazardFactor`/`driftExposureFactor` that `ApiaryObservation:948+` carries.
**Fix:** add both fields to the quality row.

## Previously reported, now resolved / no longer reproducing (verified this run)
- Stock, water-point and sprayer-route hazards are all scored and exposed via `assessHiveSiting` — **[S]** confirmed. Water-point hazard **is** represented (`SITING_WATER_HAZARD`, `apiary-quality.ts:694-703`).
- Drift deposition is weather/site-dependent and poisons colonies (`weather.ts#driftDepositionFactor:1340`, `bees.ts:1000-1014,1021-1051`) — **[S]** confirmed.
- **Reposition relocation fix:** `manageBeesReposition` now sets `siteKind: site` (`registry-livestock-bees-actions.ts:1140,1249`) — older "hazard survives relocation" claim no longer reproduces for that path (retained only for placement as F41-02).
