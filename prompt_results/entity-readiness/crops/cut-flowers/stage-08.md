# Stage 8 — Harvest timing: right, too early, too late

**Result: partially functional** (CF-A3 Medium — rain at cut unpriced; CF-A4 Medium — cut windows not disclosed). Gates E/R/X/F/O/S pass; P partial.

## Trace

| Layer | Current evidence |
|---|---|
| Public tool / action | `harvest_field` → `createHarvestWorkOrder`, `activate_work_order`, `get_field_status`, `get_observation`, `get_extreme_outlook`, `manage_work_windows`. |
| Exposed / schema | Whole-field or zoned; `acres` must equal field acres; `headerId` and `mismatchOverride` validated; no caller maturity/grade/date override. |
| Reachable | Booking requires `flowerStandHarvestReady` (flowering + open window + cuts owed), trafficability, a bunch price, and a ≥4-picker crew booking; outside-window booking is refused with `CROP_NOT_MATURE` carrying stage and day. |
| Handler / engine | `flower-contract.ts#flowerCutWindowAllows` converts catalog month/day windows to run days; `flowerCutCycleForYear` normalises the counter at a year boundary; `crop-completion.ts#applyFlowerHarvestCompletion` re-checks readiness at completion so a booking cannot settle after the window closes or the cycle is exhausted. |
| Too early / too late | Too early (bud stage) is refused by the `flowering` gate; late within a window accrues `harvestDelayDays` and `delayedDays × 4` grade penalty (`flower-quality.ts#flowerHarvestGrade`), plus flowering-heat haircut. Late past the window is refused outright. Rain on open blooms — **no term** (CF-A3). |
| Weather forecast before booking | `get_observation` publishes `weatherOutlook`/`forecastOutlook` p10/p50/p90 from `weather.ts#forecastWeatherWithConfidence`; `get_field_status` publishes stage/GDD and the advisory `predictedFloweringDay`. |
| Persisted state / invariants | `stand.stage`, `gddAccrued`, `cutting.cutsThisYear`, `qualityHistory`; cut ledger invariant; work-order status idempotency. |
| Observation / alert | `get_field_status` cut ledger and GDD-to-next-cut; `CROP_NOT_MATURE` result; work-window closure codes `SMOKE_RESTRICTED`/`LIGHTNING_WINDOW`/`TRAFFICABILITY` with enabling tools. |
| Ledger / NAV | Grade and delayed-days penalties flow to `quality.valueFactor`/`grade`, then to lot value and settled cash; no caller label lifts value. |
| Evidence | **source-verified**. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Four cut dates derived from persisted GDD + windows | `flowerCutWindowAllows`, `flowerStandHarvestReady`, `flowerCutCycleForYear`, `cut_flowers.json#cutting.windows` | source-verified |
| Early cut refused; late cut delayed/penalised | `registry-work-order-harvest.ts#282-296`, `crop-completion.ts#1446/#1451`, `flower-quality.ts#74` | source-verified |
| Grade/delay gates consumed at settlement and shown | `applyFlowerHarvestCompletion` (quality.grade/valueFactor), `observe-views.ts#3395-3412`, `harvestExplainView` | source-verified |
| Forecast visible before booking | `weather.ts#forecastWeatherWithConfidence`, `observe-alerts.ts#publishedForecastBand` | source-verified |
| Cut windows disclosed by tools — **missing** | `getCropGuide` emits no `cutting` block; `bulletin.stages` omits `flowering` for per-cut crops | source-verified |
| Rain at cut downgrades grade — **missing** | `crop-completion.ts#1455 rainDamagePct:0`; ` flower-quality.ts#FlowerQualityInput` | source-verified |

**Findings:** CF-A3 (Medium), CF-A4 (Medium) — exact fixes in `findings-and-fixes.md`.
A cut that should trigger regrowth does not terminate the stand (`crop-completion.ts#1627-1643`).
