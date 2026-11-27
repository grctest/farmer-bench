# Stage 8 — Harvest timing: right, too early, too late (pumpkin)

Verdict: **Partially functional**. Frost gate and delayed-harvest factors are live; produce moisture/immature grading and frost/drydown forecast in `get_field_status` are not. Finding IDs: PF-04, PF-01.

## Evidence matrix

| Claim | Evidence | Source symbol / file:line | Class |
|---|---|---|---|
| Harvest window Oct 1–20 | Pass | `pumpkin.json:45-58` (`date_range`, Oct 1–20, year_offset 0); `crops.ts#parseCropCatalog` validates windows (`:113-120`) | source-verified |
| Too early → immature fruit, high water, immature-grade dock | Fail | `estimateHarvestMoisture` returns null for produce (`crop-completion.ts:374-379`), so no moisture loss/grade; `harvestQualityOverlay` returns no grade for pumpkin (`crop-quality.ts:453`) (PF-04) | source-verified |
| `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `drydownMoisture`, `moistureDiscountCents` consumed at settlement | Partial | helpers live (`harvest-moisture.ts:30,342`; `harvest.ts:91,136`), but produce path nulls moisture so grain discount not reached; no produce equivalent (PF-04) | source-verified |
| Fresh-market grade not priced as grain moisture | Pass (by exclusion) | `settledLotPriceCents` uses lot grade/value; `markets-tool-sell-spot.ts:304-376` grain gates gated to `unit==='bu'` and grain/oilseed class; pumpkin `lb` lot avoids grain dockage | source-verified |
| Too late → frost-killed vines/fruit, chilling injury, field rot, muddy field | Partial | `frostHarvestGate` wired with override+`frostQualityRisk` (`registry-work-order-harvest.ts:248-303`, `crop-completion.ts:1118-1146`); chilling/field rot not modelled (PF-01); wet-field traffic gating in `soil.ts#isTrafficable` | source-verified |
| Frost and drydown forecast in `get_field_status` before booking labour | Fail | `predictedHarvestMoistureFor` returns null for produce (`w3-read-tools.ts:121-130`); no frost forecast field in `getFieldStatus` (PF-04) | source-verified |
| Calendar: 1100 GDD / ~mid-May plant → maturity near harvest window | Pass (source arithmetic) | `predictedFloweringDayFor` (`phenology.ts:13-33`, plant day ~133 + 1100/12 ≈ day 225); source-derived; no runtime claim | source-verified |

## Full trace

- **Public tool/action + exact schema.** `harvest_field` (`field_id|fieldId`, optional `frostOverride|frost_override`, `forecastMinC|forecast_min_c` read at `registry-work-order-harvest.ts:235-240`), `get_field_status`, `manage_harvest action:book_crew`.
- **Registration/availability predicate.** `fieldWorkToolEntries` (registry.ts:134), `harvestLogisticsToolEntries` (`:121`); `REQUIRED_TOOL_ARGS.harvest_field:277`.
- **Handler.** `createHarvestWorkOrder` resolves forecast from `dailyWeather(seed, day)` (`:246`), `frostHarvestGate` (`:248`), returns `FROST_RISK` if override needed (`:255-268`), stamps `frostQualityRisk` on effectData (`:269-273`).
- **Engine mutation.** `crop-completion.ts#applyCropWorkOrderCompletion` computes `harvestMoisturePct` via `estimateHarvestMoisture` (`:831`), `harvestLossPct` (`:841-852`), `daysDelayed`, `frostFactor` (`:1122`), `shatterFactor` (`:853-867`), and settles graded lot (`:1152-1238`).
- **Scheduler/Night caller.** `runScheduler` completes bound harvest orders; no Night caller for produce holding (PF-01).
- **Persisted state + invariants.** lot `grade`, `moisturePct` (null for pumpkin), `harvestReport`, `storageQuality` (absent for pumpkin); `assertStateInvariants` checks lot quantity/value non-negative and ids (`invariants.ts:806-809,892-895`).
- **Observation/alert.** `get_field_status` shows `predictedHarvestMoisture` only for grain (`observability.ts:348-357`), no frost forecast; `FROST_RISK` rejection with enabling tool.
- **Ledger/NAV settlement.** `settledValueFactor` includes frost/quality/grade → `valueCentsPerUnit` (`crop-completion.ts:1182-1184`), sold via `settledLotPriceCents`.
- **Source symbols.** `engine/crop-completion.ts#estimateHarvestMoisture:367`, `:831-867`; `engine/weather.ts#frostHarvestGate:1203`; `tools/registry-work-order-harvest.ts:235-303`; `tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor:111`.
- **Evidence class.** source-verified (calendar projection is source-derived arithmetic, not runtime-probed).
