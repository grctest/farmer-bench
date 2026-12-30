# Stage 08 — Harvest timing: right, too early, too late

## Scope

Cut only at `flowering` inside a catalog window; too early blocked; too late penalised; delay/heat/rain damage; four dates derived from persisted GDD; forecast visible before booking.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `harvest_field` (whole + zoned); `get_weather_forecast`/field `weatherOutlook` |
| Reachable | pass | booking checks `flowerStandHarvestReady`; wrong-stage/window/counter → `CROP_NOT_MATURE` |
| Executed | pass | `flowerHarvestReady` re-checked at completion (`applyFlowerHarvestCompletion` throws if not ready) |
| Effective | partial | early cut blocked; **late-cut penalty is keyed to `findMaturityOrdinal` = 0.95 × 650 = 617.5 GDD, not flowering onset 325** (F-04); rain at cut hardwired 0 (F-03) |
| Observable | partial | refusal `CROP_NOT_MATURE` does not say which of stage/window/counter failed (F-07); `floweringHotDays`, `daysPastMaturityForStand` published |
| Settled/durable | pass | GDD-derived `qualityHistory` feeds `evaluateFlowerQuality` |
| Repeatable | pass | cut counter increments and stays consistent with the year boundary |

## Trace

| Element | Detail | Evidence class |
|---|---|---|
| Public tool/action | `harvest_field` (and zone fan-out) | source-verified |
| Schema | `{fieldId, cropId, acres?, headerId?, machineId?}` | source-verified |
| Registration | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` / `createZonedHarvestWorkOrder` | source-verified |
| Availability predicate | `flowerStandHarvestReady` (stage, cut count, catalog window); trafficability; harvest window block | source-verified |
| Handler | `applyFlowerHarvestCompletion` | source-verified |
| Engine mutation | `harvestDelayDays`, `harvestQualityOverlay` → `evaluateFlowerQuality` (`delayedDays * 4` stress, flowering hot-day loss) | source-verified |
| Scheduler/Night caller | scheduler activation; agronomy quality tick feeds `floweringHotDays` | source-verified |
| Persisted state/invariants | `flowerCutting.cutsThisYear`, `stage`, `floweringHotDays`; `flowerCutLedgerError` | source-verified |
| Observation/alert | heat alert; `predictedFloweringDay`; no window-open/deadline alert (F-14) | source-verified |
| Ledger/NAV | none until settlement stage | source-verified |
| Exact symbols | `src/farmbench/engine/flower-contract.ts#flowerHarvestReady`, `#flowerCutWindowAllows`; `src/farmbench/engine/crop-completion.ts#harvestDelayDays`, `#findMaturityOrdinal`, `#applyFlowerHarvestCompletion`; `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `#evaluateFlowerQuality`; `src/farmbench/engine/phenology.ts#flowerStandHarvestReady` | source-verified |

## Detail

- Right timing: `flowerHarvestReady` demands `stage === 'flowering'` and a day inside one of the four catalog windows; a cut before flowering is refused (`CROP_NOT_MATURE`).
- Too late: `evaluateFlowerQuality` charges 4 stress points per `daysDelayed`, but `harvestDelayDays` derives `daysDelayed` from `findMaturityOrdinal` (95% of the 650 GDD target = 617.5). A flower stand is legal to cut at 325 GDD and stays `flowering`; a 15-day-late cut at, say, 450–550 GDD is scored `daysDelayed = 0` (F-04). This is the concrete "overlate" gap.
- Rain: `harvestQualityOverlay({ rainDamagePct: 0 })` in `applyFlowerHarvestCompletion`; `FlowerQualityInput` has no rain field (F-03). Weather forecast is visible (`weatherOutlook` / `forecastWeatherWithConfidence`) before booking.
- The cut does not terminate the stand: non-final cut resets it to `planted` (see stage-07).

## Status

**Partially effective** — early-cut gate and heat loss live; late-cut and rain penalties are mis-keyed/missing (F-03, F-04). Evidence: `source-verified`; runtime not probed.
