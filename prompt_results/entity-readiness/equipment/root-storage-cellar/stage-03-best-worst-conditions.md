# Stage 3 - Best and worst conditions

Verdict: **Partially functional** (source-verified). Finding RC-03.

## Claim under test

Best is a ventilated cellar curing potatoes 10-14 days at 13-16 C, then holding 4-10 C / 90-95% RH 7-14 days, and clamping beets 10-30 days under frost protection. Worst is warm, dry or freezing, an interrupted cure, an overlong clamp, or storage past storability. `advanceStoredCropQuality` and the root decay path must change quality and cwt from persisted temperature/humidity/days; 0.45-0.95 storability and 1-12% per 30 days must apply; `buildObservation` must publish cure progress, temperature, humidity and the next tool.

## Trace

| Condition | Live path | Class |
|---|---|---|
| Root decay | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` 1218+ (Night caller `agronomy.ts` 2150): `idealMonthlyLoss = clamp((1-storability)*30, 0.01, 0.12)` (1442-1446), `monthlyLoss` clamped to [0.01, 0.6] (1448-1470) | source-verified |
| Temperature/RH | `#rootCellarConditionMultiplier` 1146-1181: warm `(T-10)*0.12`, cold `(4-T)*0.04`, dry `(90-RH)*0.02`, bruise/rot uplifts, clamp [1,3] | source-verified |
| Clamp | `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` applied at 1430-1435 (protected/warm/wet/frozen) | source-verified |
| Ventilation | `ventilationOn === false` -> 1.5x (1436-1440) | source-verified |
| Rot clock | `#potatoCellarRotSharePct` 1189-1215 from elapsed days, holding window, temperature, RH | source-verified |
| Frost | `applyRootFrostExposure` (`crop-quality.ts`, called `agronomy.ts` 2150-2170) charges unprotected root lots from weather `tMinC` | source-verified |
| Observation | `StorageObservation` (`observe.ts` 1600-1620): curingDays, holdingTempC, holdingRhPct, ventilationOn, elapsedHoldingDays, holdingWindowDays, storageLossPct, storability, cellar rot, enabling tool | source-verified |

## RC-03 (Medium): cure/hold are lot-day arithmetic, and the 13-16 C cure band is priced as "warm"

`curingDays` is computed at harvest (`potatoCureOutcome`, 5/8/14/21 from soil temperature) and persisted, but no staged cure state machine consumes it: decay is a single elapsed-days formula over holding temperature/RH. `rootCellarConditionMultiplier` penalizes any temperature above 10 C as warm, so the documented 13-16 C cure band is scored as a penalty rather than a valid cure regime, and the 10-14 day cure / 7-14 day hold timers are not separately enforced.

Fix: add a persisted cure phase (start day, target days, band) that transitions to hold, with the multiplier using the cure band while curing and the 4-10 C band while holding. Positive regression: 14 days at 14 C then 7 C / 92% yields less rot than 14 days at 14 C with no phase change. Negative: 30 days at 14 C still accrues the warm penalty.

## Notes

- Storability 0.45 maps to the 12% monthly cap, 0.95 maps to ~1.5%; the published 1-12% band is respected.
- The 10-30 day clamp band is validated in `store_root_crop` (`INVALID_CLAMP_HOLD_DAYS`), with an out-of-band catalog cure window clamped only for the default.
