# Gate 6 — Observable and actionable

> Required proof: frost, drought, drydown and grain alerts disclose cause, severity, ids, deadline and
> an enabling tool before loss.

**Verdict: Partial.**
Run identity: seed 1, `realism_v1`, 365 days, `full`/`individual` resolved, `baseline`/`standard`/`pragmatist`. Runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`, `get_field_status`, `get_crop_guide`, `get_storage_status`, `get_work_orders`, `get_upcoming_obligations`, `manage_work_windows`, `get_weather`-family reads. |
| Registration and availability predicate | Observe-domain tools are phase `'*'`; `get_field_status` is order 1.5 (`src/farmbench/tools/registry/observability.ts#observabilityToolEntries`). |
| Handler | Observation builders in `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/observe-alerts.ts`. |
| Engine mutation | None: observation is read-only over settled state. |
| Scheduler/Night caller | `#buildObservation` runs each round; work-window caching at Night (`src/farmbench/engine/work-windows.ts#advanceWorkWindowNight`). |
| Persisted state read | Stand stress/`etDeficitFactor`, `shatterPct`, lot moisture/wet hours/storage quality, work orders, notices, deadlines. |
| Observation/alert | See table below. |
| Recovery action | Each alert names a tool where implemented. |
| Buyer/disposal gate | Not applicable to the readout. |
| Ledger/NAV settlement | None (advisory projections carry `settlementInput: false`). |
| Exact source symbols | `src/farmbench/engine/observe-alerts.ts#crop:water_stress`, `#crop:frost`, `#crop:lodging`, standing-shatter alert, `WET_HOLDING_LIMIT` mapping; `src/farmbench/engine/phenology.ts#frostEscapeProjectionFor`; `src/farmbench/tools/registry/observability.ts` sorghum block and `predictedMaturityDay`/`frostEscapeMarginDays`/`frostRisk`; `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines`. |
| Evidence class | source-verified. |

## Alert inventory for sorghum

| Hazard | Alert/readout | Discloses | Enabling tool | Timing |
|---|---|---|---|---|
| Drought | `crop:water_stress:<field>` | stage `overall`, ET deficit factor, Ky, advisory basis | `get_soil_report` | at factor < 0.85, i.e. while loss is accruing |
| Frost damage | `crop:frost:<field>` | frost injury percent | (message says review frost protection) | after ≥ 20% injury, i.e. after loss |
| Frost risk before maturity | `get_field_status` fields `predictedMaturityDay`, `frostEscapeMarginDays`, `frostRisk` | projection at `CALIBRATED_DAILY_GDD` 12 against default frost day 290 | `harvest_field` / field read | read-only, any day |
| Late planting window | `get_upcoming_obligations` planting-window rows (`#plantingWindowDeadlines`) and `outside_catalog_window` reason on booking | due day, late tiers, `plant_field` | `plant_field` | before/at booking |
| Lodging | `crop:lodging:<field>` | tangled stand after wind/rain | `get_field_status` | mature stands |
| Standing shatter | `crop:<shatter>` alert | shed percent | `harvest_field` | ≥ 5%, high at ≥ 15% |
| Wet bin / heating | `SILO_HEATING` notice | lot, bushel loss, realized cents | `manage_storage` | at heating risk |
| Wet holding limit | `WET_HOLDING_LIMIT` code mapping | lot limit | `manage_storage` | when the limit is reached |
| Grain storage risk | `get_storage_status` (`#grainStorageRiskReadout`) | mycotoxin index, heating, next-day spoilage, sample suspicion, storage-sensitive flag | `manage_storage` | read |
| Harvest drydown | `predictedHarvestMoistureFor` in `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` | seven-day moisture estimate from profile + weather | `harvest_field` | read |
| Crop guide | `get_crop_guide` | windows, maturity days, **finalPlantingDay for sorghum** (`finalPlantingDayForCrop`) | `plant_field` | read |

## Gaps

1. **No planting-time frost gate for sorghum.** Because `sorghum` is absent from
   `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C`, `FROST_TENDER_CROPS` excludes it and
   `#frostPlantingGate` returns `gated: false`. A forecast frost at planting produces no
   `FROST_RISK` refusal and no failed-stand risk, while the agronomy kill gate still kills the stand at
   the default 0 °C hardiness. The agent is not warned before the loss.
2. **No disease alert for sorghum.** With no `PEST_PROFILES` entry, `crop-zones` infectionPressure is
   0 and no scouting/threshold alert can fire.
3. **Frost damage alert is post-loss.** It fires at ≥ 20% injury rather than before the cold night;
   the pre-loss signal is only the advisory `frostRisk` read in field status.

Every listed enabling tool resolves against the registry (`src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`); `manage_storage` and `get_soil_report` are registered tools.
