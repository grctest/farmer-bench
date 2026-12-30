# Stage 1 — Orientation

## Question

Does the storage readout expose lot temperature, clamp condition and the frost exposure threshold before a cold night?

## What the design says

- `lat.md/crops.md#Crop quality and rotation memory` — stored quality is one persisted record on the lot (`storageQuality`), aged Nightly by `advanceStoredCropQuality`; root lots carry curing/storability and a clamp condition.
- `lat.md/crop-operations.md` (`Quality grading`) — `rootFrostExposureLossPct` charges 0.5% per sub-zero degree, capped at 5%, to unprotected root lots (this is the only published statement of the lens).
- `lat.md/weather.md#Daily weather` — the daily record carries `tMinC`; there is no lot-level frost threshold published anywhere in the docs.
- `lat.md/environmental-systems.md` — currently contains no root-cellar / storage-frost section even though the prompt names it as the storage-conditions authority.

## What the code does

- Observation projection: `src/farmbench/engine/observe.ts:651-686` builds `v6.rootLotQuality` with only
  `id, cropId, sugarPct?, tarePct?, grade?, clampDays, clampHoldDays?, frostProtected, storageLossPct` plus
  an `enablingTool` taken from `deliver_to_coop` (which is bushel-grain-only).
- It does **not** publish `holdingTempC`, `holdingRhPct`, `ventilationOn`, the `clampCondition` string
  (only the `frostProtected` boolean), nor any frost threshold / tonight's `tMinC`.
- `store_root_crop` (`src/farmbench/tools/registry/storage.ts:3056`) and `configure_root_store`
  (`storage.ts:3487`) persist `holdingTempC` / `holdingRhPct` / `ventilationOn` on the lot, but nothing reads
  them back through the observation.
- The only frost-threshold literal in the model is the `tMinC >= 0` early return inside
  `src/farmbench/engine/crop-quality.ts:496` (`rootFrostExposureLossPct`); it is not exported as a named constant
  or surfaced to the agent.
- Cold-night alerts exist only for standing crops (`src/farmbench/engine/observe-alerts.ts:1598-1605`,
  `1858-1875`) and for field freeze risk (`observe-views.ts:3002-3023`, per-field `freezeRiskTonight`); there is
  no storage-side pre-frost alert.

## Runtime probe (seed 1, day 276, `tMinC = -6.8 °C`)

After `store_root_crop {lotId, temperatureC: 7, relativeHumidityPct: 92}`:

- `store_root_crop` returned `OK`, `clampCondition: null`, `clampProtectionBasis: 'unprotected'`,
  `storageTemperatureC: {min: 4, max: 10}`, `storageHumidityPct: {min: 90, max: 95}`, `clampHoldDays: 14`,
  `potatoHoldingWindow.windowDays: 11`.
- `get_observation` returned `v6.rootLotQuality`:
  `{ id, cropId: 'potato', grade: 'US No. 1', clampDays: 0, clampHoldDays: 14, frostProtected: false, storageLossPct: 0, enablingTool: 'deliver_to_coop' }`.
- No `holdingTempC`, no clamp condition name, no frost threshold and no `tMinC` alongside the lot.

## Verdict

**Partial.** The agent can see the *state* that protection produces (`frostProtected`) and accumulated
`storageLossPct`, and it gets `storageTemperatureC`/`storageHumidityPct` (the catalog band) from
`store_root_crop`. It cannot see the temperature/humidity it recorded, the exact clamp condition, the 0 °C
threshold, or any warning before a sub-zero night. The cold-night hazard for storage is therefore not
observable before it fires (and, per [03-night-writer.md](03-night-writer.md), does not even fire on a
normal sub-zero night).

## Fix

- `src/farmbench/engine/observe.ts` (`rootLotQuality`, ~line 660): add
  `holdingTempC`, `holdingRhPct`, `ventilationOn`, and `clampCondition` to each row; replace the
  coop `enablingTool` with `manage_storage` for root lots (the coop is bushel grain only).
- Export a named `ROOT_FROST_THRESHOLD_C = 0` from `src/farmbench/engine/crop-quality.ts`
  (`rootFrostExposureLossPct`, line 496) and add a `rootFrostRisk` row to the observation:
  `{ lotId, tMinC: weather.tMinC, thresholdC, exposurePct, frostProtected }`, plus a medium alert when
  `tMinC < 0 && !frostProtected`.
- `lat.md/environmental-systems.md`: add a "Root storage and frost loss" subsection pointing at
  `rootFrostExposureLossPct`, `applyRootFrostExposure`, `rootCellarConditionMultiplier` and
  `protectClampLot`; the prompt cites this doc as the storage-conditions authority but it has no section.

