# Gate 3 - Progressive and bounded

**Verdict: Pass.** Gain loss, condition drift, pen decay, BRD severity and withdrawal all accumulate over days under explicit clamps.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | Repeated ticks with an incomplete ration, crowded bunk, frozen trough, dirty pen or an untreated infection |
| Registration/availability predicate | Herd live (`head > 0`) |
| Handler | Engine tick only |
| Engine mutation | `healthPct`, `conditionScore`, `disease.severity`, `disease.daysRemaining`, `treatments`, `predation.beddingConditionPct`, `tickMortalityDebt` |
| Scheduler/Night caller | `createLivestockSystem` each phase, Night settlement |
| Persisted state | as above plus `avgWeightKg` and `manureKg` |
| Observation/alert | `HERD_PREVALENCE`, `HERD_ATTRITION`, `PADDOCK_PARASITE_LOAD`, `reserveAlerts`, `health:*` |
| Recovery action | Correct ration, thaw water, muck out, treat with withdrawal |
| Buyer/disposal gate | Sale gate reads the resulting condition/health/clinical/disease state |
| Ledger/NAV settlement | Mortality write-off and feed/treatment postings |
| Exact source symbol | `conditionDrift` (`livestock-reserves.ts:138`), `dailyMortality` (`:196`), `beefCarcassGrade` (`livestock-processing.ts:296`), `penConditionGainFactor` (`livestock-husbandry.ts:1872`) |
| Evidence class | source-verified |

## Clamps

- `healthPct` in `[0, 100]` (`livestock.ts:310-326`, `livestock-tick.ts:379-399`); `conditionScore` in `[1, 5]` (`livestock-reserves.ts:182`, `livestock-tick-helpers.ts:301-304`).
- Mortality rate `<= 1`, head loss `<= head`, debt in `[-0.999, 0.999]` (`dailyMortality:261-268`, `settleMortality:445-463`).
- Within-herd incidence `<= 2` percentage points/night (`livestock-cohorts.ts#WITHIN_HERD_INCIDENCE_CAP_PCT`); within-herd mortality `<= 0.0005` (`livestock-tick.ts:167-182`).
- Pen condition floors at `40` under predation-seam decay (`src/farmbench/engine/predation.ts:905-919`), so `penConditionGainFactor` stays in `[0.75, 1]` (`livestock-husbandry.ts:1876-1877`).
- Ammonia caps at `50` ppm with at most 60% ventilation relief (`livestock-husbandry.ts:1903-1940`).
- Beef carcass grade is a ladder `standard < select < choice < prime`, with a health/ration/disease ceiling (`livestock-processing.ts:296-330`).
- Processor capacity is a finite integer slot ledger (`processorDailyCapacity` = 60% of total herd head, at least the largest herd, capped at 500, `livestock-processing.ts:75-140`; `withProcessorSlotBooking:227-246`).

## Progression

A feedlot bought at its purchase weight grows through `advanceAnimalsGrowth`/herd gain under the calibrated FCR, so the carcass grade weight share rises over the 4-6 month cycle. An incomplete ration lowers the output multiplier and the switch penalty lasts `RATION_TRANSITION_DAYS`; a crowded bunk discounts intake; frozen water cuts `waterSufficiency`; an untreated infection raises prevalence and severity decay is only `0.01`/night. Each is bounded and none can drive a negative head or cash value.
