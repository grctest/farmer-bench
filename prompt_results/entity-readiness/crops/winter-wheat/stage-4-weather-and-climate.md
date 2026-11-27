# Stage 4 — Weather and climate: good and bad

**Verdict: Partially functional.** The 0/25 °C, 1,650 GDD basis, small-grain Ky 1.0/1.3 curve, heat/frost/crust/waterlogging/hail/drought chain and the live vernalization gate are present. The Fusarium head-blight path is live at settlement but its spray timing is not stage-gated and its disease pressure is a generic quality proxy; vernalization progress is not published; °F scaling is enforced at catalog load.

Persona/frame: seed `ww-audit-2026`, `standard`, horizon 730 days, runtime not re-probed.

## Evidence matrix

| Claim | Evidence | Class | Gate | Result |
|---|---|---|---|---|
| GDD basis 0/25 °C, 1650 °C-days; °F input scales ×1.8, never ±32 | `winter_wheat.json:4-10`; `catalog/crops.ts#assertCanonicalGddUnits:54-84` rejects ambiguous keys and states the ×1.8 rule | source-verified | Exposed | pass |
| `vernalizationIncluded` uniquely true; gate live | `quarterlyCropGdd()` → `effectiveGddForDay()` → `vernalizationProgress()` at `agronomy.ts:542-578`, `phenology.ts:709-736` | source-verified | Executed | pass |
| An un-vernalized stand does not accrue full GDD | `effectiveGddForDay` multiplies thermal GDD by `vernalizationProgress` (`phenology.ts:717-735`) | source-verified | Effective | pass |
| `get_field_status` publishes vernalization progress | `observability.ts:250-362` has no vernalization key; `vernalizationSatisfied` symbol absent from `src/` | source-verified | Observable | **fail** (WW-02) |
| small_grain Ky 1.0 overall / 1.3 boot–anthesis consumed at the right stage | `yield.ts#WATER_STRESS_KY:190-197`, `#waterStressStageFor:224-244` (`flowering → boot_anthesis`), `#etDeficitYieldFactor:263-272` | source-verified | Effective | pass |
| Crusting, replant, waterlogging, drought, flowering heat, hail, frost | `timing-curves.ts#crustingEmergenceLossFraction`, `#replantTriggered`, `#floweringHeatYieldFactor:476`, `#frostKillFactor:209`; `agronomy.ts:1126`, `:348`; `weather.ts#hailDamageForField` | source-verified | Effective | pass |
| Wet/humid head period drives Fusarium infection and mycotoxin outcome | `pests.ts#PEST_PROFILES.fusarium_head_blight:154-168` exists; `crop-completion.ts:1049-1058` uses `sprayedAtHead` + `1 - cumulativeQuality` instead of the profile or `stand.infectionPressure` | source-verified | Effective | **fail** (WW-03) |
| Feekes 10.5.1 spray window is live and timing changes outcome | no growth-stage gate on fungicide settlement (`crop-operations.ts#applySprayWorkOrderCore:460-569`); any fungicide sets `sprayedAtHead` at `crop-completion.ts:1036-1050` | source-verified | Executed | **fail** (WW-03) |
| Weather inputs and field variation published before decisions | `observability.ts:273-305` publishes rain, leaf wetness, infection pressure, hail, frost, flowering hot days, predicted flowering day, Ky stage | source-verified | Observable | pass |

## Full trace

**Public tool/action + exact schema.** `spray_field` (field_work, `*`) requires `field_id|fieldId`, `product_id|productId`, `rate_l_ac|rateLPerAc` (`registry.ts#REQUIRED_TOOL_ARGS:267-271`); accepts optional `growthStageAtApplication` (a `SplitNStage` used only for nitrogen), boom/nozzle/pressure/water-volume and `harvestDay` for PHI. `get_forecast`, `get_climate` and `get_field_status` are the observation tools. No public tool accepts a Feekes code. (source-verified)

**Registration/availability predicate.** Single `spray_field` entry, unique in `TOOL_REGISTRY`; `providerVisibleTools():520` keeps it visible; `availableToolsForState():498-504` plus work-window/label gates can reject a spray (PHI/REI/PLANT_BACK/BUFFER are hard blocks per `lat.md/tool-domains.md:29` committed-artifact) but there is no growth-stage predicate. (source-verified)

**Handler.** `crop-completion.ts#applyCropWorkOrderCompletion` dispatches `spray_field` to `applySprayWorkOrder` (`crop-operations.ts:867`), which consumes chemistry and records efficacy, drift, scouting and resistance. `growthStageAtApplication` is read only in `applyFertilizerWorkOrder` (`crop-operations.ts:185`). (source-verified)

**Engine mutation.** `agronomy.ts#createAgronomySystem` computes `cropGdd` via `quarterlyCropGdd` (`:711-721`), stores `infectionPressure`/`leafWetnessHours` on the stand (`:1277-1279`), and folds stress into `stand.cumulativeQuality`; `yield.ts#etDeficitYieldFactor` prices stage-specific deficits. At harvest `crop-completion.ts:1049-1058` derives `diseaseFactor`/`diseaseGrade` from `fusariumTimingAdjustment`. (source-verified)

**Scheduler/Night caller.** `createStandardSystems` (`systems.ts:166-200`) registers the scheduler, agronomy and market systems; daily weather advances via `weather.ts#dailyWeather` keyed by the single published seed (`lat.md/weather.md:31-35` committed-artifact). (source-verified)

**Persisted state + invariants.** `CropStand` carries `vernalizationIncluded`, `gddAccrued`, `infectionPressure`, `leafWetnessHours`, `floweringHotDays`, `waterStressKyStage`, `etDeficitFactor` (`phenology.ts:56-118`); `assertStateInvariants` validates stand planting year/day and quality accumulator (`state/invariants.ts:571-580,657-658`). No cumulative chilling-hours field is persisted. (source-verified)

**Observation/alert.** `get_field_status` publishes leaf wetness, infection pressure, predicted flowering day, hail/frost and Ky stage (`observability.ts:298-305`); `observe-alerts.ts#noticeEnablingTool` names the next tool. Vernalization progress is absent. (source-verified)

**Ledger/NAV settlement.** `diseaseFactor` multiplies lot value and `diseaseGrade` downgrades the lot in `crop-completion.ts#applyCropWorkOrderCompletion`, feeding `settledLotPriceCents` via grade discounts. Mycotoxin risk is priced again at sale in `markets-tool-sell-spot.ts:377-432`. (source-verified)

**Exact source symbols.** `catalog/crops.ts#assertCanonicalGddUnits:54`; `phenology.ts#effectiveGddForDay:709`, `#vernalizationProgress:649`, `#photoperiodFactor:665`; `agronomy.ts#quarterlyCropGdd:542`, `#chillingHoursSincePlanting:514`, `#dayLengthHours:496`, `:711-721,1277`; `yield.ts#WATER_STRESS_KY:190`, `#waterStressStageFor:224`, `#etDeficitYieldFactor:263`; `pests.ts#fusarium_head_blight:154`; `crop-quality.ts#fusariumTimingAdjustment:785`; `crop-completion.ts:1036-1058`; `observability.ts:298-305`. (source-verified)

**Findings touching this stage.** WW-02 (High), WW-03 (High), WW-07 (Medium). See `findings-and-fixes.md`.
