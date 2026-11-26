# Stage 7 — Growth and monitoring

Stage verdict: **Partially functional**. GDD advancement, stage gating and stress telemetry are live; the flowering forecast is miscomputed, and no population-basis replant recommendation is published for oats.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `createCropStand` sets 1100 GDD target, 4.4 °C base, predicted flowering | source-verified | `phenology.ts:202-250`; `crop-completion.ts:640-678` | Pass |
| `gddForDay` / `stageForGdd` advance through planted→emergence→vegetative→flowering→grain_fill→mature | source-verified | `phenology.ts:254-277,280-294` | Pass |
| Live tick advances the stand via `advanceCropStandTick` with `quarterlyCropGdd` | source-verified | `agronomy.ts:711-721`; `crop-completion.ts:1501-1560` (`advanceFieldCrop`) | Pass |
| `advanceStandDayWithClimate` / `effectiveGddForDay` used live | source-verified | `phenology.ts:709-736,739-789`; only `effectiveGddForDay` is called by `agronomy.ts:562` (winter-wheat branch); `advanceStandDayWithClimate` has no live caller outside exports | Partial |
| Vernalization irrelevant for oats | source-verified | `crops/oats.json:9` false; `agronomy.ts:558-560` returns plain thermal GDD | Pass |
| `photoperiodFactor` irrelevant for oats | source-verified | same branch; `phenology.ts:665-683` otherwise exported only | Pass |
| `dailyQualityProduct` stage-gated and bounded [0,1] | source-verified | `phenology.ts:414-452`; called per night at `:375-378` | Pass |
| `get_field_status` publishes population, stage, predicted flowering, stresses, next tool | source-verified | `observe-views.ts:1272-1558`; `tools.md:21-24` (opportunities) | Partial (flowering wrong, OAT-04; no oats replant recommendation, OAT-12) |
| `vernalizationProgress` correctly irrelevant here | source-verified | no caller for oats | Pass |
| Predicted flowering date can be planned around | source-verified | `phenology.ts:32` uses 1100/12 ≈ 92 d → effectively maturity date | **Fail** (OAT-04) |

## Full trace

1. **Public tool / action + exact schema.** `get_field_status` (generated closed schema; `fieldIds|field_ids`, `include_zones`, `cursor`, `limit`) — `observability.ts:183-215`; `get_crop_guide` — `observability.ts:774-881`; `scout_field` (generated closed schema; `fieldId`, `zoneId`) — `field-work.ts:386-394`; `get_observation` via dispatcher (`lat.md/tools.md:24`).
2. **Registration / availability predicate.** `observabilityToolEntries` (`tools/registry.ts:116`), `fieldWorkToolEntries` (`:134`), `observeToolEntries` (`:114`); phase `*` for both read tools; `availableToolsForState` (`:498-517`).
3. **Handler.** Read-only; `getFieldStatus.invoke` builds field blocks from live state (`observe-views.ts:1272`); `scoutField.invoke` writes `field.scoutingHistory` and returns observed pressure with enabling advice (`field-work.ts:551-627`).
4. **Engine mutation.** `advanceFieldCrop` calls `advanceCropStandTick` with per-phase GDD and six quality channels (`crop-completion.ts:1531-1548`), then appends cumulative nutrient uptake (`:1549-1558`); `advanceCropStandTick` closes the daily quality integral only at night (`phenology.ts:370-410`); `createCropStand` stamps `predictedFloweringDay` (`:227-230`).
5. **Scheduler / Night caller.** `runTick` ordering (`tick.ts:26-43`); `createAgronomySystem` nightly pass (`agronomy.ts:1290-1333`) and `advanceStoredCropQuality` at night only (`:1363-1366`).
6. **Persisted state + invariants.** `cropStand.gddAccrued/stage/dailyQuality/cumulativeQuality/qualityAccumulator/qualityHistory/predictedFloweringDay/waterStressKyStage/infectionPressure`; daily accumulator must be closed at night (`phenology.ts:348-353` throws otherwise); `state/invariants.ts` checks safe integer quantities and ledger cash.
7. **Observation / alert.** `projectFieldBlocks` publishes stage, `gddAccrued`, `growthGdd`, water/nutrient/thermal/pest/physical/management quality means, population facts, `waterStressKyStage`, `etDeficitFactor`, `infectionPressure`, `floweringHotDays`, `predictedFloweringDay` (`observe-views.ts:1490-1558`); `buildObservation` adds opportunities with `tool`/`label`/`requires` (`lat.md/tools.md:24`).
8. **Ledger / NAV settlement.** `growingCropValueCents(stand, field.acres)` enters NAV (`scoring.ts:962`); no cash posts mid-growth; quality feeds lot value at harvest (`crop-completion.ts:1138-1184`).
9. **Exact source symbols.** `phenology.ts:202` `createCropStand`, `:254` `gddForDay`, `:280` `stageForGdd`, `:321` `advanceCropStandTick`, `:414` `dailyQualityProduct`, `:649` `vernalizationProgress`, `:665` `photoperiodFactor`, `:709` `effectiveGddForDay`, `:739` `advanceStandDayWithClimate`; `agronomy.ts:542` `quarterlyCropGdd`, `:1290`; `crop-completion.ts:1501` `advanceFieldCrop`; `scoring.ts:962`.
10. **Evidence class.** `source-verified`; no runtime probe.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Monitoring tools registered once. |
| Reachable | Pass | Phase `*`, no hidden prerequisites. |
| Executed | Pass | Stand advances each tick. |
| Effective | Partial | Biology real; flowering forecast misleading (OAT-04). |
| Observable + recoverable | Partial | Rich telemetry minus a correct flowering date and oats replant trigger. |
| Settled + durable | Pass | Daily accumulator invariant source-verified. |
| Repeatable + economical | Pass | Deterministic, no mutation in reads. |

**Findings:** OAT-04, OAT-12.
