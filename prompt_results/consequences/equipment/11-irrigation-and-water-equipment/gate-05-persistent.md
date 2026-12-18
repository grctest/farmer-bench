# Gate 5 - Persistent

Field water, moisture, burst/overdue debt, right expiry, condition and damaged
output must survive their documented boundaries. All rows are **source-verified**
unless marked.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Any water mutation, then reads (`get_water_status`, `get_winterisation_status`, `get_infrastructure_status`, `get_field_status`, `get_observation`); `end_day`/year rollover |
| Registration/availability predicate | Phase-gated reads; rollover via the clock system |
| Handler | `water.ts#waterToolEntries`, `infrastructure.ts#infrastructureToolEntries`, `observability.ts` |
| Engine mutation | `water-rights.ts#normalizeWater`, `#ensureFieldWater`, `#burstActive`; `scoring.ts#waterRightCapitalCents` |
| Scheduler/Night caller | `tick.ts#runTick`; finance Night; year rollover |
| Persisted state | `water.rights[].usedMl/expiresYearIndex`, `irrigationEvents[]`, `field.soil.waterMm`, `zones[].soilWaterMm`, `burstUntilDay/burstCostPosted`, `winterisedYearIndex/Day`, `pivotUniformityPct`, `frostGuardOrdinal`, `vriSettlement`, `extendedSystems.waterOps`, `extendedSystems.infrastructure.assets[].failed`, `runoffStamps`, `sensors[].drift`, structures/machines condition |
| Observation/alert | `get_water_status` fields, `get_winterisation_status`, infrastructure status, field water-service projection |
| Recovery action | Repair, winterise, renew right, recalibrate |
| Buyer/disposal gate | NAV waterRights/structure/machine buckets read the persisted condition/expiry |
| Ledger/NAV settlement | `scoring.ts#computeNav` prices rights, structures, machines, infrastructure |
| Exact source symbol | `src/farmbench/engine/water-rights.ts#burstActive` |
| Evidence class | source-verified |

**Verdict: PASS with documented boundaries.** No silent reset of condition or
failed assets was found; the annual water allocation reset is explicit.

## Boundary behaviour

| State | Boundary | Behaviour |
|---|---|---|
| `rights[].usedMl` | Crop-year change | Reset to 0 on the first water use of the new year by `normalizeWater` when `lastIrrigationYearIndex !== yearIndex`; a purchase mid-year carries prior use clamped to the new limit (`acquireWaterRight`). This is an explicit annual allocation, not a hidden reset. |
| `expiresYearIndex` | Year index | `ensureFieldWater` refuses only when `expiresYearIndex < yearIndex`; the expiry year itself remains usable. `scoring.ts#waterRightCapitalCents` uses the same comparison, so NAV and the gate agree. |
| `winterisedYearIndex` | Crop-year change | A prior-year stamp no longer counts (`winterisationStatus` requires equality with the current year), so the burst exposure returns each year after day 280. |
| `burstUntilDay` | Absolute day, crosses year | `absoluteDay(yearIndex, day)` makes the 21-day window continuous across rollover; `burstCostPosted` keeps the Night bill from reposting. After the window, `burstActive` returns false even if the stamp remains, so irrigation resumes 21 days after the break; a repair clears the stamp earlier. |
| `burstCostPosted` | Repair | `clearBurstFromField` removes both stamp and marker; a second repair cannot charge. |
| Water-system/structure condition | Months and years | `structuresWearNight` decrements 0.5 every 30th day and persists; `applyStructureWeatherDamage` writes storm damage; NAV prices condition.
| Machine condition/hours/fuel | Ticks and years | `applyMachineWear`, `recordMachineDistanceKm`, fuel tank draw and `outOfService/readyTick` persist on the machine row. |
| Infrastructure `failed` | Until repair | Persisted with `failedYearIndex/Day`; the once-per-year notice stamp suppresses repeats; `repairInfrastructureAsset` clears it and sets condition 100. |
| Sensor drift | Days and years | `advanceSensorDriftNight` accrues from the last drift (or install) date and stamps the day; only `recalibrateSensor` writes it down. |
| Runoff stamps | Capped history | `stampDrainageRunoff` appends and slices to `MAX_DRAINAGE_RUNOFF_STAMPS`; `floodRunoffExposureBonusPct` reads them later. |
| Irrigation event history | 400-record cap | `applyIrrigateCompletion` slices the newest 400, so very old events are intentionally lost while rights carry the cumulative `usedMl`. |
| Damaged output | Harvest lot | The harvested lot carries the stand's grade/quality; nothing in the water layer resets it at rollover. |

## Persistence defect

`water-operations.ts#waterSystemStatus`, `#advanceWaterOpsNight` and
`#checkStockWater` resolve weather with `dailyWeather(seed, day)` - no climate
regime and no year index. On year 2 the same seed/day returns year-0 weather, so
the persisted freeze/frost state of a later year is judged against the wrong
weather (prior finding F-11-01, still open; see `findings-and-fixes.md`).
