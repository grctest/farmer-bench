# Findings and fixes

Severity-ranked findings for `prompts/extra-prompts/spatial/05-zone-rollup-farmer.md`,
re-derived from source plus fixed-seed (`--seed 1`) probes on 2026-12-29.

Each finding cites a file/symbol with its live-caller chain and/or a probe
output in `probes/`.

| Id | Severity | Finding | Evidence | Fix |
|---|---|---|---|---|
| F-01 | **Medium** | **Field/zone grid quality is not exposed to the agent.** `buildObservation` (`src/farmbench/engine/observe.ts:5509`), `get_zone_detail` (`docs`/observability) and `get_management_zones` carry no `qDay`/`qDayByZone`/`gridQuality`. Only `get_grid_status` exposes `qDayByZone`, and it reads process-local `lastGridTickStats()` (`src/farmbench/tools/registry/grid.ts:120`), not persisted `state.gridQuality`; a resumed/fresh session loses it until the next tick. | `probes/probe-01-orientation.seed1.out` (`mentionsQDay: false`, `exposesQDay: false`); `probes/probe-03-live-zone-nav.seed1.out` (`gridToolExposesQDayByZone` present only after a tick). | Add `fieldQuality: { qDay, qDayByZone }` from `state.gridQuality?.fields[field.id]` to `buildObservation`; add `qDay` to `get_zone_detail`; in `tools/registry/grid.ts`, prefer `state.gridQuality?.fields[fieldId]` over `lastGridTickStats()`. |
| F-02 | **Medium** | **NAV breakdown zone lines ignore the grid quality factor.** `zoneGrowingLines` (`src/farmbench/engine/zone-observability.ts:164`) values each zone stand without `gridQualityFactorFor`, while the scored total (`scoring.ts#cropAssetValues` 1580 → `zoneCropValues`) applies `qDayByZone`. So `get_nav_breakdown` zones lines do not reconcile to `components.growingCrops` on gridded runs. | `probes/probe-03-live-zone-nav.seed1.out`: big-zone-low `growingCrops: 189` vs `zoneLinesSum: 710`; `breakdownMatchesScoredTotal: false`. | Apply `gridQualityFactorFor(state, field.id, zone.id)` in `zoneGrowingLines` (or delegate to `zoneCropValues`), and assert zone lines sum to the growing bucket in `reconcileNavBreakdown`/tests. |
| F-03 | **Low** | **`qDayForCell` is a published helper with no live caller.** The live per-cell close is `src/farmbench/engine/spatial/kernels.ts#closeDayCell` (`grid-tick.ts:1440`); `spatial-nutrients-spray-health.ts#qDayForCell` (1182) is reached only from tests. `lat.md/spatial-internals.md#Cell nutrient and spray health` cites it as the per-cell path. | `rg -n "qDayForCell" src/` → declaration only; `probes/probe-02-rollup-weighted.seed1.out` shows the `closeDayCell` GDD path. | Delegate `closeDayCell` to `qDayForCell` (or delete the duplicate) and retarget the `lat.md` anchor; add a parity test between the two. |
| F-04 | **Low** | **`rollupZoneScalars` output is computed then dropped.** Only `field-zones.ts#describeFieldZones` (555) calls it; `define_management_zones` (`advanced-systems.ts:2860`) reads only `.zones`, and `get_management_zones` uses `describeManagementZoneSeam`, which has no `scalars`. | Source scan; `probes/probe-01-orientation.seed1.out` (`exposesScalars: false`); `probes/probe-02-rollup-weighted.seed1.out` confirms the weighting itself is correct (0.28). | Surface `scalars` in `get_management_zones` (adopt `describeFieldZones` or add the rollup to `describeManagementZoneSeam`), or remove the dead seam. |
| F-05 | **Low** | **Default scenario does not exercise uneven weighting and has no committed zoned reference year.** The seed-1 opening field is an equal 20/20 ac split; `docs/reference/scripted-year-baseline.json` is a `standard` (unzoned) year. The only seed-1 zoned year is the perf bench, which records no `qDayByZone`. | `probes/probe-01-orientation.seed1.out` (20/20 zones); `probes/probe-04-year-scale-evidence.seed1.out` (standard reference year; bench hash only). | Add a seed-1 realism reference-year attempt that records final `qDayByZone` and zone NAV, and consider an opening uneven split or a documented calibration note. |

## Negative / regression coverage to add

- Positive: 36/4 ac zones, lower `qDayByZone` on the large zone → field `qDay` and `growingCrops` move by the acreage-weighted amount (already exercised by probe 3).
- Negative: lower `qDayByZone` on the small zone must move NAV less than lowering it on the large zone (probe 3: −47c vs −521c), and the published `get_nav_breakdown` zone lines must equal the scored `growingCrops`.

## Notes

- Prior placeholder report contents were overwritten.
- No `prior/` or pre-existing `probes/` directory existed in this folder; `probes/` was created for this pass.
- No full 365-day live dispatcher year was run (see [verification.md](verification.md)).

