# Stage 8 — Harvest timing: right, too early, too late

**Verdict: fully functional.** All claims source-verified.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Harvest window Oct 1–20, finish before hard frost | `catalog/data/crops/pumpkin.json:45-58`; `weather.ts#frostHarvestGate`; `crop-kill-gates.ts#evaluateCropKillGates` | source-verified |
| Too early: immature fruit, poor colour/sugar, high water | `crop-quality.ts#harvestQualityOverlay` produce branch (`:1102-1135`), grade `immature`, `GRADE_DISCOUNTS.immature = 0.2` (`grade-discounts.ts:57`) | source-verified |
| Too late: frost-killed vines/fruit, chilling, field rot, muddy field | `crop-quality.ts#pumpkinFrostInjuryPct:2166`, `#pumpkinFrostGradeCeiling:2176`; `frostHarvestGate` quality risk; `soil.ts#isTrafficable` | source-verified |
| `estimateFieldHarvestMoisturePct` / `moistureCoupledHarvestLossPct` | `harvest-moisture.ts#estimateFieldHarvestMoisturePct:30`, `#moistureCoupledHarvestLossPct:373`; produce harvest disables the grain moisture loss (`crop-completion-harvest.ts:804-815`) | source-verified |
| `drydownMoisture` / `moistureDiscountCents` consumed where produce grading applies | `harvest.ts#drydownMoisture:248`, `#moistureDiscountCents:299`, read-side `:1028-1033`; `harvestQualityOverlay` uses fruit-water grade, not grain moisture dock | source-verified |
| Forecast frost/drydown in `get_field_status` before booking labour | `observability.ts#frostEscapeProjectionFor:892-905`; `harvest-moisture.ts#estimateFieldHarvestMoistureWithHumidityPct` | source-verified |
| Fresh grade not priced as grain moisture | `grade-discounts.ts:54-59` (`immature`/`chilled`/`rotted`); `harvestQualityOverlay` produce branch; no `moistureDiscountCents` on the produce lot | source-verified |
| Frost override must be explicit, risk persisted | `weather.ts#frostHarvestGate`; `registry-work-order-harvest.ts:566-569` stamps `frostOverride`/`frostQualityRisk` into effect data | source-verified |

## End-to-end trace

| Gate | Trace |
|---|---|
| **Exposed** | `harvest_field` / `create_harvest_work_order` / `book_custom_crew` (`manage_harvest`), `get_field_status`, `get_weather`/`get_forecast`, `get_crop_guide`. |
| **Reachable** | Harvest order requires a mature stand; `frostHarvestGate` refuses frost-sensitive harvest without override; hand-harvest crew must cover 3 hands or the order queues. |
| **Executed** | `registry-work-order-harvest.ts#createHarvestWorkOrder` validates frost gate and crew → `crop-completion-harvest.ts#applyHarvestCompletion` computes days delayed, fruit moisture, frost nights, harvest overlay, grade and value, then `harvestToInventory` mints the lot. |
| **Effective** | Early lifting yields `immature` grade (0.2 haircut) and high fruit-water; late harvest accrues frost injury, `chilled`/`rotted` grade and holding loss; a frost override persists accepted quality risk on the work-order effect and lot. |
| **Observable / recoverable** | Field status publishes predicted maturity, frost escape margin/risk and the harvest enabling tool; weather forecast bands are skill-limited (`forecastWeatherWithConfidence`), not a free oracle. |
| **Settled / durable** | Lot grade, moisture, value, `frostInjuryPct` and harvest summary row persist; invariants validate day, quantity, moisture and revenue/cost reconciliation. |
| **Repeatable** | Frost nights are derived from seeded `dailyWeather` for the 14 days before the cut, not a caller forecast; replay is deterministic. |

No open finding specific to this stage.
