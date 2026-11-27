# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that the rollup guarantee holds, or is the mechanic cosmetic?

## Intended contract (docs)

`lat.md/simulation.md#Phase clock` says night is non-interactive and closes the day; `lat.md/scoring.md#NAV and outcomes` and `lat.md/validity-evidence.md#Baselines` say published results rest on collected, recomputable evidence; `lat.md/tools.md#Observations` says the agent sees the previous-day result and NAV each round.

## What works

- The year runs and settles: the seed-1 realism session reached `clock {yearIndex:1, day:1, phase:"morning", ticks:1460}`; both zoned plant work orders completed (`WO-001` active→complete on Z-SMALL, `WO-002` queued→complete on Z-LARGE); zone stands advanced from `emergence` to `mature`; cash/ledger NAV moved from 21,134,000c to 10,680,767c over the year.
- `get_grid_status` reports a live raster checksum and per-zone moisture after work/weather, so *some* spatial truth is observable.
- The rollup math itself is deterministic and bounded ([02](02-cell-quality.md), [03](03-zone-means.md)).

## What is broken or missing for an AI agent

- **No rollup evidence is produced in the season.** All 365 night stats for F-001 were `{fieldQDay:1, qDayByZone:{}, dirtyClosed:0}`; the distinct field-quality set was `{1}`. No observation in 13 samples mentioned `qDay`/`fieldQDay`, and no read tool exposes the rollup. The agent cannot tell whether cell quality improved or collapsed.
- **No zonal crop value is settled into NAV.** `growingCrops` stayed `0` and `get_nav_breakdown.zones` stayed `[]` all year even with mature zone stands ([05](05-zone-value.md)).
- The only place `qDayRollup` output lands is `lastGridTickStats()`, a module-global diagnostic that is reset with the store and never persisted or read in `src/`. A later Night close overwrites it; it is not an audit trail.
- Therefore the "high-quality small zone must not outweigh low-quality large zone" edge has **no observable test in a real season**: the 4 ac zone and 36 ac zone both report the same neutral field quality, and neither contributes growing-crop NAV. The mechanic is cosmetic along the entire cell→zone→field→NAV chain.

## Fix

1. Persist per-zone q_day/field q_day as a bounded state seam (validated by an invariant) so every Night close leaves replayable evidence, and publish it in `buildObservation`/`get_grid_status`.
2. Feed the persisted values into `advanceAllZones` and `growingCropValueCents`, then add a metamorphic check: swapping the quality of the 4 ac and 36 ac zones must change NAV by the acreage-weighted amount, not by a plain mean.
3. Add a seed-1 integration assertion that over a 365-day zoned season `dirtyClosed > 0` on some nights, `get_nav_breakdown.zonesTotal > 0`, and the field-quality series is not constant at 1. These assertions would have failed before the fixes and are the acceptance gate for this lens.

## Evidence citations

`--seed 1` probes `YEAR clock`, `NIGHT STATS count 365 nonzeroClosed 0`, `NIGHT STATS first3/last3`, `FIELD QDAY sample distinct 1`, `OBS qDay mentions 0 of 13`, `NAV final`, `FINAL zone stands`, `get_nav_breakdown growingCrops:0 zones:[]`; `src/farmbench/engine/spatial/grid-tick.ts#GridFieldStats:146-168`, `#lastStats:163`, `#lastGridTickStats:166`; `lat.md/simulation.md#Phase clock`; `lat.md/validity-evidence.md#Baselines`.
