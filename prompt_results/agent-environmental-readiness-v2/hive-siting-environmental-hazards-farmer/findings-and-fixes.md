# Findings and fixes — hive-siting-environmental-hazards farmer

Severity order: High → Medium → Low. Source-verified; hazard/drift values runtime-probed with Node type-stripping.

## F41-01 — High — No profitable fixed-seed hazard-aware siting season

**Evidence:** `docs/reference/scripted-year-baseline.json:16-20`; no siting scenario in `mechanicScenarios:47+`; no siting lens in `lifecycle-drivers-environmental.ts:13-19`.
**Fix:** publish a careful/control `hive_siting` season with NAV/profit, mortality and honey deltas.

## F41-02 — Medium — Hazardous `siteKind` survives relocation

**Evidence:** `upsertApiarySeam` merges patch over prior (`registry-apiary-upkeep.ts:111`); `bees.ts:980-987` reads `seam.siteKind`, not `entry.placement`; `manageBeesPlace`/`manageBeesReposition` set `placement` but may omit `siteKind` (`registry-livestock-bees-actions.ts:168-187, 1204-1217`).
**Fix:** overwrite/clear `siteKind` to the new placement on every place/reposition when the caller does not supply one.

## F41-03 — Medium — Stock/water hazards ignore neighbour proximity

**Evidence:** `apiary-quality.ts:679-682` computes `proximity`; only `spray_adjacent` uses it (`:711-712`); stock (`:683-692`) and water (`:694-703`) are flat.
**Fix:** apply `proximity` to all three hazard factors.

## F41-04 — Low — Current hazard not in `get_apiary_quality`

**Evidence:** `foundation.ts#apiaryQuality:563-620` omits `sitingHazardFactor`/`driftExposureFactor`; `ApiaryObservation:948` has them.
**Fix:** add both fields.

## Resolved since older audit folders

Stock, water-point and sprayer-route hazards are all scored and exposed via the `assess_hive_siting` tool; water-point hazard is represented; drift deposition is weather/site-dependent and poisons colonies.
