# Gate 2 — Immediate and stateful

- **Verdict: Functional (source-verified).**
- **Evidence class:** source-verified.
- **Question:** does the first effect of each weather exposure change persisted crop, soil, water, herd, structure, work-order or event state rather than a transient notice?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | Night/phase advance via `end_phase`, `advance_one_day`, `end_day`; field and herd reads via `get_field_status`, `get_herd_status`, `get_drainage_status`, `get_soil_report`, `get_events`. |
| Registration / availability predicate | Interactive clock tools gated per `PHASE_WINDOWS`; Night systems run after evening close. |
| Handler | `runner/phase-advance.ts` → `facade.ts#endPhase` → `tick.ts#runTick`; `agronomy.ts#createAgronomySystem`; `events.ts#createEventSystem`; `livestock-tick.ts`; `power-system.ts`; `infrastructure-assets.ts`. |
| Engine mutation | Listed per exposure below; every mutation returns a replacement `FarmState` committed by the dispatcher. |
| Scheduler / Night caller | `tick.ts#runTick` canonical order; agronomy runs on every completed phase; event/storm/inventory/livestock pass on their own phase gates. |
| Persisted state | `state.events[]`, `state.fields[].cropStand` (`dailyQuality`, `cumulativeQuality`, `stage`), `fields[].soil`, `fields[].drainage`, `fields[].winterisedYearIndex`, `fields[].burstUntilDay`, `fields[].weedSeedbank`, `fields[].deepCompaction`, `state.herds[].health/heat/cold`, `state.inventory[].storageQuality`, `state.structures[].condition`, `state.workOrders[]`, `state.notices[]`, `state.ledger`. |
| Observation / alert | `observe.ts#buildObservation`, `observe-alerts.ts#environmentalReadinessAlerts`, `#workWindowAlerts`; per-code notices. |
| Recovery action | See gate 7. |
| Buyer / disposal gate | First-effect side is state only; sale gate reads the resulting grade/health (gate 8). |
| Ledger / NAV settlement | Emergency burst/waste/fire postings via `postLedgerEntry`; NAV recomputed from persisted state in `scoring.ts#computeNav`. |
| Exact source symbols | `agronomy.ts` field loop (fields array map; `hailDamageFactor`, `lodgingStressFactor`, `evaluateCropKillGates`, `advanceFieldCrop`); `agronomy-field-weather.ts#settleFieldWeatherAndSoil`; `soil.ts#updateSoilWithFlux`; `tile-drainage.ts#applyTileBlowout`; `water-rights.ts#applyBurstToField`; `events.ts#createEventSystem`; `livestock-tick.ts` heat/cold branch; `crop-quality.ts#applyRootFrostExposure`. |
| Evidence class | **source-verified**. |

## First persisted mutation per exposure

| Exposure | First persisted state change | Exact source |
|---|---|---|
| Heat wave / heat dome | Stand `dailyQuality` and `cumulativeQuality` thermal term falls; `floweringHotDays` increments; `cropStand.gddAccrued` pauses when `gddScale=0` (frost) or accumulates under heat; if the dome band is exceeded the stand can fail. | `agronomy.ts` `thermalQuality` fold (~2050), `evaluateCropKillGates` |
| Flood / waterlogging | `field.soil.waterMm` rises via `updateSoilWithFlux`; `pondDepthMm` set; `physicalQuality` ×0.7 (`floodActive ? 0.7 : 1`); `waterQuality` ×0.5; kill gate for drown-out sets `stage:'failed'`, `dailyQuality:0`. | `agronomy-field-weather.ts`, `agronomy.ts` (2060, 1880), `crop-kill-gates.ts` |
| Hail swath | `hailIntensityByField` persisted on telemetry (`hailDamagePct`) and stand quality falls by `hailDamageFactor`; above `HAIL_KILL_THRESHOLD=0.6` the stand fails. | `agronomy.ts:1803-1845`, `yield.ts#hailDamageFactor`, `crop-kill-gates.ts:230` |
| Wind | `lodgingPct` from `lodgingPercentFromWeather` reduces `lodgingStressFactor` in `physicalQualityRaw`; structures/machines take storm damage; incidents open. | `agronomy.ts:1790`, `events.ts` storm damage loop |
| Frost | `frostKillMinC` uses `frostPocketOffsetForProfile` floor and `evaluateCropKillGates` yields `frostSurvivalFactor`/`gradedFrostFactor`; `perennialBlock.frostInjuryPct` stamped on Night; stored root lots lose quantity/value. | `agronomy.ts:1402`, `perennial-blocks.ts`; `crop-quality.ts#applyRootFrostExposure` |
| Tile blowout | `drainage.tileBlowout=true`, `lastBlowoutYearIndex`, `tileBlowoutDetail` (before/after coefficient), plus `TILE_BLOWOUT` notice and repair work order. | `agronomy-field-weather.ts` night branch, `tile-drainage.ts#applyTileBlowout` |
| Pipe burst | `field.burstUntilDay` stamped, `burstCostPosted`, `BURST_PIPE` notice, `65,000c` repair posted once. | `agronomy.ts:2358-2400`, `water-rights.ts#burstPipeOutcome`, `agronomy-charges.ts#settleAgronomyCharges` |
| Livestock heat/cold | Herd `heat`/`cold` danger state, intake factor and water-freeze fraction change health/water reserves and the persisted observation view; health drop persists. | `livestock-tick.ts` 242–320, `livestock-ration.ts#heatIntakeFactor`, `livestock-reserves.ts#waterFreezeFraction` |
| Pests | `weedSeedbank`, `cropStand.qualityHistory`/`settledPestProfileId`, `pestQuality` fold; `field.fieldHistory` record at harvest. | `agronomy.ts:1513`, `pests.ts#advancePestPressure`, `crop-quality.ts` |
| Perennials | `perennialBlock.frostInjuryPct`, disease pressure, `yieldHistory` entry, `field.lastPerennialHarvestYearIndex`. | `perennial-blocks.ts#recordBlockYield`, `#perennialBlockFactor` |
| Structures / power | `structure.condition` reduced; `power.outageUntilDay`, generator fuel burn; `incidents[]` opened. | `events.ts` structure/machine loop, `power-system.ts#reportStormGridOutage` |

## Statefulness verdict

Every exposure's first effect lands in persisted `FarmState` (not a notice-only projection). The only advisory-only paths are the forecast interval, the compaction projection and `deepCompactionCarryover`'s disclosure; those are explicitly labelled non-settlement in source. **Passes** except for the F-03 disclosure/settlement divergence (which is a persistence bug, not an immediate-effect gap).

