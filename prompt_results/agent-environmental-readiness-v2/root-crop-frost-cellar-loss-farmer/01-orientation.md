# Stage 1 — Orientation

Question: does the storage readout expose lot temperature, clamp condition and the frost exposure threshold before a cold night?

## What works

- **source-verified** `InventoryLotState.storageQuality` carries `clampCondition`
  (`protected|warm|wet|frozen`), `storageLossPct` and moisture, and `get_storage_status`
  projects stored lots with their quality and clamp condition.
- **source-verified** the outdoor temperature for the night is seeded weather (`weatherForStateRead(...).tMinC`), and the forecast tool can show the coming minimum.
- **source-verified** `rootCellarConditionMultiplier` publishes the warm/cold/dry/bruise/rot effect on monthly storage loss, so the agent can see what holding conditions are doing.

## Gaps

- The countdown "tonight will cost X%" is not shown before the Night; the agent must know the 0.5%/degree rule and the forecast minimum.
- The lot readout does not flag which lots are frost-exposed (root weight lots lacking `storageQuality` are skipped entirely by `applyRootFrostExposure`).

## Fix

- `src/farmbench/tools/registry/storage.ts` status action: add `projectedFrostLossPct` per lot from the forecast `tMinC` and `clampCondition`.
