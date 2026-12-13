# Gate 6 — Observable and actionable

`buildObservation`, forecast intervals, work-window alerts and events disclose cause, ids, deadline and enabling tool before loss. Evidence class: **source-verified**; forecast remains advisory.

| Condition | Earliest observation | Discloses | Enabling tool | Registered |
|---|---|---|---|---|
| Storm / event onset | event watch/warning notices with days-to-onset | event name, severity, affected systems | derived per event | yes |
| Hail / wind | event notice, incident handoff | event, incident kind | `respond_to_incident` | yes |
| Frost window | `frostHarvestGate` refusal with override path; field status frost data | forecast min, hardiness, buffer | harvest override / delay | yes |
| Heat/cold livestock | herd heat/cold alerts, reserve quality report | band, herd id | `manage_livestock` care, `manage_water_ops` | yes |
| Trafficability | `assessWorkWindow` codes | `TRAFFICABILITY`, `SMOKE_RESTRICTED`, `LIGHTNING_WINDOW`, restart delay | `manage_work_windows`, `install_tile` | yes |
| Tile blowout | `TILE_BLOWOUT` notice | field id | repair work order | yes |
| Burst pipe | `BURST_PIPE` notice (once per field-year) | field id, repair tool | `repair_burst_pipe` | yes |
| Pest pressure | pest alerts, forecast-labelled projected seedbank | pressure, profile | `spray_field`, `get_crop_guide` | yes |
| Perennial injury | `perennialBlockAlerts` | block id, care tool | `prune_perennial_block` | yes |
| Deep compaction | `deepCompactionCarryoverAlerts` under `DEEP_COMPACTION_CARRYOVER_ID` | field id, persisted compaction, projected carry | `get_soil_report` | yes |

Forecasts are explicitly projections: `forecastWeatherWithConfidence` publishes p10/p50/p90 and `forecastIntervalCoverage` scores them only for past target days; the observation labels forecast-derived numbers with `FORECAST_BASIS` and `settlementInput: false`.

## Caveat

The frost gate readout and settlement weather can disagree under a non-neutral climate regime because the gate reads regime-blind weather (F10-03). The alert itself is registered and actionable, but its number may not match what settlement will do.

## Verdict

Gate 6 passes on disclosure, with the F10-03 caveat.
