# Stage 3 — Best and worst conditions (cure, hold, clamp, rot)

**Verdict: Partially functional**

## Claim under test

A ventilated cellar curing potatoes 10–14 d at 13–16 °C then holding 4–10 °C / 90–95 % RH for 7–14 d, and clamping sugar beets 10–30 d under frost protection, changes persisted cwt and quality; 0.45–0.95 storability and 1–12 % loss per 30 days are applied; `buildObservation` publishes cure progress and the next enabling tool before the crop is lost.

## Complete trace

| Gate | Finding | Evidence class |
|---|---|---|
| Exposed | `store_root_crop`, `manage_storage` (`protect_clamp`), `configure_root_store` are provider-visible storage-domain tools; `advanceStoredCropQuality` is engine-only and invoked by the Night path (`agronomy.ts#advanceStoredCropQuality`, line 2196). | source-verified |
| Reachable | `store_root_crop` stamps `storageQuality` with `storability`, `curingDays`, `storedYearIndex/Day`, `ventilationOn`, optional `holdingTempC/holdingRhPct`, `clampHoldDays` (10–30, default = clamped catalog curing window) and `clampCondition`. Out-of-band `clampHoldDays` returns `INVALID_CLAMP_HOLD_DAYS` (`storage.ts:2939–3074`). | source-verified |
| Executed | Night `advanceStoredCropQuality` computes `idealMonthlyLoss = clamp((1 − storability) × 30, 0.01, 0.12)` — the 0.45–0.95 / 1–12 % band (`crop-quality.ts#potatoCureOutcome:169–180`, `#advanceStoredCropQuality:1453–1457`). | source-verified |
| Executed | `rootCellarConditionMultiplier` adds warm (T>10), cold (T<4), dry (RH<90), bruise and rot shares; `potatoCellarRotSharePct` accrues a bounded 0–60 % rot share from elapsed days and the recorded readings; `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` scales clamp loss 1 / 1.8 / 2.4 / 3 for protected / warm / wet / frozen. Sugar-beet sucrose falls and tare rises with clamp days and regrades from measured values. | source-verified |
| Effective | `targetLoss` removes real cwt (`quantity: Math.round(lot.quantity × keep)`), value and grade; `regradedRootGrade` / `sugarBeetGradeForMeasuredQuality` move the persisted grade; `storageLossPct` accumulates (`crop-quality.ts:1507–1630`). | source-verified |
| Effective (frost) | `applyRootFrostExposure` (Night, `agronomy.ts:2203`) charges `rootFrostExposureLossPct` (0.5 % per sub-zero degree, cap 5 %) as real cwt/value loss plus a `ROOT_FROST_EXPOSURE` notice unless the clamp is protected. | source-verified |
| Observable | `buildObservation` publishes `rootHoldingAlerts`, every root lot's sugar/tare/grade/`clampDays`/`clampHoldDays`/`frostProtected`/`storageLossPct`, a `clamp-overrun` alert (>30 d), and `grainStorageView` cure/occupancy rows with `enablingTool` hints (`observe.ts#buildObservation:456–511`; `observe-views-slices.ts#grainStorageView`, `#rootHoldingWindowStatus`). | source-verified |
| Settled | Single root-decay writer: `market-system.ts:606–611` explicitly skips root lots so grain shrink cannot double-charge them. | source-verified |

## Defects

- **RC-CALLER-CLIMATE (High):** the Night decay reads `quality.holdingTempC` / `quality.holdingRhPct`, which are **caller-reported** at `store_root_crop` and `configure_root_store`. `storageAirForDay` (which ignores caller overrides and uses seeded weather) exists but is **not** called by this path — it is used by aeration/bin-entry/infrastructure reads only. An agent can declare 7 °C / 92 % RH and avoid warm/dry rot regardless of weather.
- **RC-CURE-TIMERS (Medium):** the 10–14 d cure / 7–14 d hold are lot-day arithmetic against `rootHoldingDays` (catalog holding hours collapsed to one 10–30 d window; potato = 11 d), not accumulated climate exposure. The 13–16 °C cure band is only prose (`handling_notes` says 10–15 °C; no cure temperature is persisted), and `rootCellarConditionMultiplier` penalises 13–16 °C as "warm", so a textbook cure accelerates modelled loss.

## Evidence matrix

| Symbol | Role | Class |
|---|---|---|
| `potatoCureOutcome` | storability 0.45–0.95, loss 1–12 %/30 d, catalog cures days | source-verified |
| `advanceStoredCropQuality` | authoritative Night root decay + regrade | source-verified |
| `rootCellarConditionMultiplier`, `potatoCellarRotSharePct` | climate/bruise rot multiplier | source-verified |
| `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` | protected/warm/wet/frozen clamp loss | source-verified |
| `applyRootFrostExposure` | frost cwt loss + notice | source-verified |
| `storageAirForDay` | weather-only air resolver — **not** wired to root decay | source-verified |
| `rootHoldingWindowStatus`, `rootHoldingAlerts` | cure/hold progress disclosure | source-verified |

Back to the [pack index](README.md).
