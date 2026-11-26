# Stage 7 — Growth and monitoring

**Verdict: Partially functional.** The stand advances across the year boundary with GDD, stage, quality history and predicted flowering, and the field status publishes most decision variables. Vernalization progress is not published and is recomputed from a single-day soil temperature proxy rather than a cumulative counter; `advanceStandDayWithClimate` has no live caller.

Persona/frame: seed `ww-audit-2026`, `standard`, horizon 730 days, runtime not re-probed.

## Evidence matrix

| Claim | Evidence | Class | Gate | Result |
|---|---|---|---|---|
| `createCropStand`, `gddForDay`, `stageForGdd` wired | `crop-completion.ts#applyCropWorkOrderCompletion:640-678` → `phenology.ts#createCropStand:202`, `#gddForDay:254`, `#stageForGdd:280` | source-verified | Executed | pass |
| `advanceStandDayWithClimate` / `effectiveGddForDay` / `photoperiodFactor` advance the stand | only `agronomy.ts#quarterlyCropGdd:542` calls `effectiveGddForDay`; `advanceStandDayWithClimate` has zero callers outside barrels | source-verified | Executed | partial (WW-07) |
| `vernalizationProgress` essential here is gated | `phenology.ts#effectiveGddForDay:709-736` → `agronomy.ts:562-578` | source-verified | Executed | pass |
| Chilling is a cumulative, irreversible counter | `agronomy.ts#chillingHoursSincePlanting:514-535` recomputes `elapsedDays × hourlyRate(currentSoilTempC)` each tick; no accumulated field | source-verified | Effective | **fail** (WW-07) |
| `dailyQualityProduct` is stage-gated / stress integrated | `crop-completion.ts` sets `stand.sensitivities` from `CROP_STRESS_WEIGHTS.winter_wheat` (`phenology.ts:472`); `dailyQualityProduct` at `phenology.ts:414-452`, stage tracking `:280-294` | source-verified | Effective | pass |
| Stand advances across the year boundary | `phenology.ts:775-781` wraps day `% 365` and increments `yearIndex` at day 365; `qualityHistory[].yearIndex` closes per Night tick | source-verified | Settled+durable | pass |
| `get_field_status` publishes population, stage, vernalization progress, predicted flowering, water/N stress and next enabling tool | publishes `emergedPlantsPerAcre`, `crop.stage`, `predictedFloweringDay`, `waterStressKyStage`, `etDeficitFactor`, `infectionPressure` (`observability.ts:296-305`) but **no vernalization progress** and no next enabling tool for vernalization | source-verified | Observable | **fail** (WW-02) |
| `get_field_status` gdd readout uses the live stand | `observability.ts:311` reads mirrored `field.gddAccrued`, updated in `agronomy.ts:882` | source-verified | Observable | pass |

## Full trace

**Public tool/action + exact schema.** `get_field_status` (observe, `*`, `field_ids[]`/`fieldId`, cursor/limit, `include_zones`) is the monitoring tool; `get_crop_guide` supplies a generic stage list (`observability.ts:825-832`); `get_soil_status`, `get_forecast`, `get_climate` and `get_profit_levers` are supporting reads. (source-verified)

**Registration/availability predicate.** `get_field_status` order 1.5, unique registry entry, `phase: '*'`, not a placeholder (`observability.ts:182-190`; `registry.ts:380-441,520`). Available from opening state, including before a stand exists (crop is `null`). (source-verified)

**Handler.** `getFieldStatus.invoke` (`observability.ts:191-374`); stand fields projected at `:295-315`. (source-verified)

**Engine mutation.** `createAgronomySystem` computes `cropGdd` via `quarterlyCropGdd` (`agronomy.ts:711-721`), applies `applyCropNutrientUptake`, computes pollination, heat/frost/lodging disease factors, then calls `advanceCropStandTick` through the field settlement path (`crop-completion.ts:1531`) and writes `field.gddAccrued` (`agronomy.ts:882`). `phenology.ts#advanceCropStandTick:321-411` closes the daily quality integral at Night. (source-verified)

**Scheduler/Night caller.** `systems.ts:166-200` registers scheduler before agronomy; Night standing is `PHASE_WINDOWS.night.interactive = false` (`clock.ts:24-30`). Owner-only farms still run agronomy via the shared system set. (source-verified)

**Persisted state + invariants.** `CropStand` fields listed in `phenology.ts:56-118` are persisted; `assertStateInvariants` checks stand planting Year/day (`:571-580`), `qualityAccumulator` day/year match (`:657-658`), and `phenology.ts:347-353` rejects an unclosed day. History grows one record per Night tick. (source-verified)

**Observation/alert.** `observability.ts:296-305` publishes `emergedPlantsPerAcre`, `replantRecommended`, `leafWetnessHours`, `infectionPressure`, `hailDamagePct`, `frostDamagePct`, `floweringHotDays`, `predictedFloweringDay`, `waterStressKyStage`, `etDeficitFactor`; `observe-alerts.ts#noticeEnablingTool` carries enabling tools for other domains. No vernalization readout. (source-verified)

**Ledger/NAV settlement.** `crop-valuation.ts#growingCropValueCents` values the living stand from `stand.yieldPotentialPerAcre × cumulativeQuality` and catalog reference price; no direct ledger posting per tick. (source-verified)

**Exact source symbols.** `phenology.ts#createCropStand:202`, `#stageForGdd:280`, `#advanceCropStandTick:321`, `#dailyQualityProduct:414`, `#vernalizationProgress:649`, `#effectiveGddForDay:709`, `#advanceStandDayWithClimate:739`; `agronomy.ts#chillingHoursSincePlanting:514`, `#quarterlyCropGdd:542`, `:711-721,882,1277`; `crop-quality.ts#fusariumTimingAdjustment:785`; `observability.ts:296-315`; `state/invariants.ts:571-580`. (source-verified)

**Findings touching this stage.** WW-02 (High), WW-07 (Medium). See `findings-and-fixes.md`.
