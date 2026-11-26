# Stage 7 — Growth and monitoring

Stand creation, GDD/stage advance, quality product and rich field observations are live, including potato blight pressure; the stage ladder is generic (`flowering`/`grain_fill`) rather than tuber-specific.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `createCropStand`/`gddForDay`/`stageForGdd`/`advanceStandDayWithClimate` advance stand | source-verified | PASS | `phenology.ts#createCropStand:`, `#gddForDay`, `#stageForGdd:280-292`, `#advanceStandDayWithClimate`; wired in `agronomy.ts:360-367` |
| `effectiveGddForDay`/`photoperiodFactor` applied | source-verified | PARTIAL | `phenology.ts#photoperiodFactor`; potato short-photoperiod response deferred per `catalog/data/crops/README.md:65` |
| `dailyQualityProduct` stage-gated | source-verified | PASS | `phenology.ts#dailyQualityProduct`; used by `agronomy.ts` quality fold `:1302` |
| `get_field_status` publishes population/stage/predicted flowering/water+N stress/blight/next tool | source-verified | PARTIAL | `observability.ts:295-325`, `:269-317`; generic stage names |
| Potato stages = planted→emergence→vegetative/tuber initiation→tuber bulking→mature/vine kill | source-verified | FAIL (naming) | `phenology.ts:36-41` stage union has `flowering`/`grain_fill`, no tuber stage; `yield.ts:194,242` has `tuber_initiation_bulking` only as Ky stage |

## Full trace

- **Public tool/action + exact schema.** `get_field_status`, `get_observation`, `scout_field`, `advance_one_day` (dispatcher). Read tools `*`; no hidden prerequisite.
- **Registration/availability predicate.** Unique registrations; read tools provider-visible (`providerVisibleTools:520`); phase index `TOOLS_BY_PHASE:452`.
- **Handler.** `getFieldStatus` projects `field.cropStand` and `field.cropQuality` (`observability.ts:285-325`); `buildObservation:1669` builds compact agent view with alerts/deadlines/opportunities.
- **Engine mutation.** Stand advanced each tick by `agronomy.ts#createAgronomySystem:629`: GDD (`phenology.ts#gddForDay`), stage (`stageForGdd`), daily quality, blight pressure nightly (`agronomy.ts:860-889`), crusting/emergence loss and replant recommendation (`crop-zones.ts:1287-1310`).
- **Scheduler/Night caller.** `runTick:80` canonical order clock→climate→events→scheduler→agronomy→…; nightly inventory cure/shrink at `agronomy.ts:1362-1366`.
- **Persisted state + invariants.** `field.cropStand` (stage, gddAccrued, cumulativeQuality, predictedFloweringDay, crustLossPct, emergedPlantsPerAcre, leafWetnessHours), `field.cropQuality`; invariants validate stand quality ledger and sensitivities sum.
- **Observation/alert.** `get_field_status` publishes all decision fields; `observe-alerts.ts#noticeEnablingTool` and `observe.ts` carry enabling tools; blight pressure visible (`observability.ts:315`).
- **Ledger/NAV settlement.** Growing crop value `crop-valuation.ts#growingCropValueCents:42`; quality product drives realized harvest value; no separate stage settlement.
- **Exact source symbols.** `engine/phenology.ts#createCropStand#gddForDay#stageForGdd#advanceStandDayWithClimate#dailyQualityProduct#predictedFloweringDayFor`, `engine/agronomy.ts#createAgronomySystem`, `engine/yield.ts#WATER_STRESS_KY`, `tools/registry/observability.ts#getFieldStatus`, `engine/observe.ts#buildObservation`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Gate notes

Exposed/Reachable/Executed/Effective PASS (advance is real). Observable PARTIAL (generic stage names). Settled PASS. Repeatable PASS. Minor finding folded into F-05/F-10.

## Stage verdict

**Partially functional.** The stand advances and is observable with blight pressure; tuber-stage labelling is generic and short-photoperiod response is deferred.
