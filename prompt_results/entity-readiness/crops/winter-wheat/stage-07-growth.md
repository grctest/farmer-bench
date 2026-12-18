# Stage 7 — Growth and monitoring

**Verdict: Fully functional for observation.** Evidence class: `source-verified`.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Stage ladder planted → emergence → vegetative/tillering → dormant/vernalizing → stem elongation → boot → anthesis → grain fill → mature, Feekes markers | `engine/phenology.ts#STAGE_GDD_FRACTIONS`, `#stageForGdd:534`, `#stageForStandGdd:650`; `lat.md/crops.md#Crop development` | source-verified |
| `createCropStand`, `gddForDay`, `stageForGdd`, `advanceStandDayWithClimate` | `engine/phenology.ts#createCropStand:442`, `#gddForDay:508`, `#stageForGdd:534`, `#advanceStandDayWithClimate:1212` | source-verified |
| `effectiveGddForDay` and `vernalizationProgress` essential here | `engine/phenology.ts#effectiveGddForDay:1147`, `#vernalizationProgress:1063` | source-verified |
| `photoperiodFactor` (winter wheat long-day) | `engine/phenology.ts#photoperiodFactor:1095`; `engine/agronomy.ts#photoperiodResponseClassForStand`, `#SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS` | source-verified |
| Stand advances across year boundary | `engine/phenology.ts#advanceCropStandTick:640` rolls `yearIndex` at `day === 365`; stand persisted in `field.cropStand` | source-verified |
| `dailyQualityProduct` stage-gated | `engine/phenology.ts#dailyQualityProduct:831`, called from `advanceCropStandTick` via accumulator | source-verified |
| `get_field_status` publishes population, stage, vernalization progress, predicted flowering, water/N stress, next enabling tool | `tools/registry/observability.ts:1036-1091`; `engine/observe-views.ts:748/3358` (`WINTER_WHEAT_CHILLING_HOURS`); `engine/observe-alerts.ts#fieldDecisionProjection` | source-verified |

## Complete trace

- **Public tool / action + schema:** `get_field_status` (order 1.5, phase `*`, read-only), `get_observation` (order 0), `get_crop_guide`, `get_soil_report`, `get_zone_detail` (zoned stands).
- **Registration / availability:** `tools/registry/observability.ts#observabilityToolEntries`; `tools/registry/observe.ts#observeToolEntries`; phase `*` ⇒ always available.
- **Handler:** field-status handler resolves catalog crop and stand, computes `vernalizing`, `satisfied`, `harvestWindow`, `requiresMultiYear`, wheat `sproutRiskPct` and `blightPressure`; `predictedHarvestMoistureFor` provides pre-harvest moisture (`tools/registry/w3-read-tools.ts`).
- **Engine mutation:** none in reads; growth mutation happens in `engine/agronomy.ts:1996-2010` via `advanceFieldCrop` → `advanceCropStandTick`, fed by `quarterlyCropGdd`/`effectiveGddForDay` and night chill.
- **Scheduler / Night caller:** every tick (`engine/agronomy.ts#createAgronomySystem`, fixed scan 10 via `engine/systems.ts#createStandardSystems`); zoned stands credit Night chilling and run long-day GDD through the same vernalization scaling (`lat.md/crops.md:46`).
- **Persisted state / invariants:** stand GDD, quality accumulator/history, stage, vernalization hours, predicted flowering; invariants bound finite/non-negative values and enforce daily quality closure (`advanceCropStandTick` throws on unclosed day).
- **Observation / alert:** vernalization diagnosis string ("GDD stays gated until a cold night accrues the remaining hours"), `predictedFloweringDay`, advisory `frostEscapeProjectionFor`, anthesis percentiles, water-stress Ky diagnostics; drought/boot–anthesis risk visible before the window closes.
- **Ledger / NAV settlement:** none in reads; `engine/crop-valuation.ts#growingCropValueCents` values the standing crop from GDD progress (unhaircut mark; scoring owns the 0.85 haircut).
- **Exact symbols:** as in matrix; all `source-verified`.

## Findings

None. The observation surface is unusually complete: an agent can diagnose a warm-autumn vernalization failure and an approaching boot–anthesis drought. Note that in the 365-day scored horizon the stand reaches at most autumn/dormant stages for a Sep planting, so the spring/summer observation stages are only exercised in a hypothetical 730-day run (WW-01).

## Resolved since prior audit

- "Missing vernalization observation is a real finding" — resolved: `get_field_status` publishes progress/satisfied/diagnosis (`observability.ts:1056-1072`).
