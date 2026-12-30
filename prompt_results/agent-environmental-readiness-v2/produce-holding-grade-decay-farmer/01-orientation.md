# 1 — Orientation

## Question

**Does the lot readout expose holding hours, clamp condition and projected grade before a sale decision?**

## Sources

- `lat.md/crops.md#Crop quality and rotation memory` — produce holding, `produceHoldingLoss`.
- `lat.md/weather.md#Daily weather` — holding temperature reference.
- `src/farmbench/engine/observe-views-slices.ts#grainStorageView` (produce lot branch).
- `src/farmbench/tools/registry/observability.ts#getStorageStatus` (`get_storage_status`).
- `src/farmbench/tools/registry/storage.ts#storageToolEntries` (`hold_produce`).
- `src/farmbench/engine/observe.ts#buildObservation` (`v6.rootHolding`).

## What works

- The `get_observation` `storage.lots` row for a held pumpkin lot exposes, before any sale decision (`runtime-probed`, `probes/probe-orientation.seed1.out`):
  `lotId, productId, quantity, unit, grade, storageLossPct, holdingTempC, holdingRhPct, enablingTool, elapsedHoldingDays, holdingWindowDays, holdingWindowExceeded, storedYearIndex, storedDay`.
  - `elapsedHoldingDays` = 6 and `holdingWindowDays` = 14 after five Nights; `holdingWindowExceeded` flips at 16 days (`probes/probe-decay.seed1.out`).
  - `storageLossPct` is the persisted cumulative loss and matches the Night trace (0.0786 at 5 nights, 0.22 at 14).
  - `holdingTempC` / `holdingRhPct` are the recorded/derived holding condition (the produce analogue of a clamp condition).
- `grade` is present once the lot has stepped (e.g. `rotted` after 13 nights); a sound lot carries `grade: null` (the grain crawler later resolves it as `US No. 1`, see [05-profit.md](05-profit.md)).
- `hold_produce` returns `holdingWindowHours` (catalog 168–336), `safeTemperatureC` (10–13), `safeRelativeHumidityPct` (70–75), `projectedLossPct` and `projectedGrade` (`probes/probe-orientation.seed1.out`).

## What is broken or missing for an AI agent

1. **No projected grade in the readout.** The observation storage row has no `projectedGrade`/`projectedLossPct`. The only projection is returned by the *mutating* `hold_produce` call (`projectedLossPct: 0.0943`, `projectedGrade: null`). An agent that just wants to decide whether to sell must issue a write to see the projection, and the projection only exists for the current clock instant.
   - `probes/probe-orientation.seed1.out` → `observationHasProjectedProduceGrade: false`.
2. **No holding hours.** The readout and the physical state are day-granular: `elapsedHoldingDays` only; `hold_produce` returns the window in hours (`holdingWindowHours`) but never the elapsed hours. The Night writer multiplies elapsed days by 24 (`advanceStoredCropQuality`), so sub-day holding is not modelled. The prompt's "holding hours" is therefore only partly exposed (window hours yes, elapsed hours no).
3. **No produce section on `get_storage_status`.** `get_storage_status` returns `lots` (grain readout), `rootLots`, `flowerLots` — no `produceLots`. The pumpkin lot only appears in the grain `lots` array with grain-only fields (`moisturePct: null`, `wetHoldingHours: 0`, `mycotoxinRiskIndex: 0`, `siloHeatingRisk: false`) and no holding window/condition/chilling/projection. This is the pre-existing caveat recorded in the prompt notes.
4. **No clamp condition for produce.** `clampCondition` is a root-storage field (`store_root_crop`, `configure_root_store`, `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`). Produce has no clamp state; the cool chain is represented by `holdingTempC` / `holdingRhPct`, which the observation does expose.
5. **No produce holding alert.** `observe.ts` builds `v6.rootHolding` from `rootHoldingAlerts`; the probe shows `v6Keys: ["storageCondition", "rootHolding"]` and 0 produce/holding alert codes in the 30 observed alerts. A produce lot can exceed its window silently (`probes/probe-decay.seed1.out` shows `holdingWindowExceeded: true` with no alert code).

## Exact fixes

- `src/farmbench/engine/observe-views-slices.ts#grainStorageView` (produce branch, ~lines 473–492): add `elapsedHoldingHours` (from `produceHoldingWindowStatus` × 24), `holdingWindowHours`, `projectedLossPct` and `projectedGrade`, computed with `produceHoldingLoss({ profile: produceHoldingProfileForCrop(...), holdingHours: elapsedDays * 24, temperatureC: quality.holdingTempC, relativeHumidityPct: quality.holdingRhPct })`. Reuse the same helper the Night writer calls so the readout cannot drift.
- `src/farmbench/tools/registry/observability.ts#getStorageStatus` (~lines 308–355): add a `produceLots` block built from `produceHoldingWindowStatus` + the same projection helper, and exclude produce lots from `grainLots` (`preSaleStorageRiskView`) so grain-only fields stop being attached to produce.
- `src/farmbench/engine/crop-quality.ts#produceHoldingAlerts` (new, mirroring `rootHoldingAlerts` at line 441) and wire it in `src/farmbench/engine/observe.ts` beside `rootHoldingAlerts` (line 641) and in `grainStorageView` `alerts` beside `rootAlerts` (~line 658).
