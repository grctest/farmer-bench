# Stage 3 — Decay

**Question:** does `produceHoldingLoss` change the persisted grade on the Night cadence?

**Answer:** yes — the Night pass computes the loss from the catalog profile and recorded
conditions and writes incremental value loss, grade and loss/chilling shares back onto the lot.
This is the decay-to-lot write that was missing in the prior audit and is now **resolved**.
Quantity is still not reduced for produce.

## What works (source-verified)

- `produceHoldingLoss` (`src/farmbench/engine/crop-quality.ts:798-847`) derives:
  `base = min(1, hours/window.max) × 0.22`, plus bounded `chill`, `heat`, `dry` and `wet` channels
  from the catalog bands, clamped to `0.85`. `chilled`, `chillingPct` (pumpkin-only, explicit
  10 °C injury ceiling via `PUMPKIN_CHILLING_INJURY_MAX_C` at `crop-quality.ts:788-789`) and a
  grade of `chilled` or `rotted` (≥ 0.2) are returned. A caller price or grade label is never read.
- `advanceStoredCropQuality` (`crop-quality.ts:1264-1631`) has a dedicated produce branch
  (`crop-quality.ts:1410-1452`): it calls `produceHoldingLoss` with `holdingHours = elapsed × 24`
  and the persisted `holdingTempC`/`holdingRhPct`, adds a bruise/chilling floor, compares against
  the prior `storageLossPct`, and on increase writes `valueCents` with the incremental
  `keep = (1 - target) / (1 - previous)`, sets `grade` from the outcome, and persists
  `storageLossPct` and `chillingPct`. The incremental `keep` means the same cumulative loss is not
  charged twice across Nights.
- **Night cadence confirmed:** `createAgronomySystem` calls
  `advanceStoredCropQuality(state.inventory, context.completedClock, state.structures)` only when
  `context.completedClock.phase === 'night'` (`src/farmbench/engine/agronomy.ts:2194-2201`). A lot
  held across days therefore accumulates real, once-per-night loss.
- `hold_produce` (`src/farmbench/tools/registry/storage.ts:3174-3197`) records the readings and
  initial storage stamps as a real state mutation; it does not itself apply the loss, so the tool
  call is not a duplicate settlement site.
- The emitted grades are priced: `immature` 0.2, `chilled` 0.25, `rotted` 0.4 in
  `src/farmbench/engine/grade-discounts.ts:54-59`, shared by `qualityAdjustedPriceCents`
  (`market-sale-paths.ts:397-405`).

## Gaps

- **Value-only decay:** the produce branch updates `valueCents`, `grade` and `storageQuality` but
  never `quantity` (`crop-quality.ts:1439-1451`), unlike the root/grain/forage branches which shrink
  quantity (`crop-quality.ts:1400-1408`, `1613-1627`). A fully rotted lot keeps its weight and can be
  sold cheaply rather than disappearing or being disposed.
- **Projection/Night disagreement:** Night uses `max(outcome.lossPct, bruiseFloor, priorChilling)`
  (`crop-quality.ts:1427-1435`) but writes `grade` from `outcome.grade` only. A bruise-driven loss
  ≥ 0.2 can therefore be persisted without a `rotted` grade, while `hold_produce`'s projection
  (`storage.ts:3216-3217`) reports only the raw outcome. The grade ladder for produce is just
  `chilled`/`rotted` plus harvest-time `immature`/frost/bruise ceilings — no intermediate rotting
  ladder.
- Graded post-harvest lots carry no `storageQuality` (`postharvest.ts:643-661`) and skip this Night
  produce branch entirely; they age on a separate 7-day shelf-life clock instead (see Stage 5).

## Fix

- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (produce branch): add a bounded
  quantity shrink at high cumulative loss (e.g. ≥ 0.25) and drop zero-quantity lots, matching the
  root/grain branch.
- `src/farmbench/engine/crop-quality.ts`: make the persisted grade a function of the *effective*
  loss (including bruise/chilling floor), and expose one projection helper reused by
  `src/farmbench/tools/registry/storage.ts#hold_produce`.

## Intent cited

`lat.md/crops.md#Crop quality and rotation memory` (`advanceStoredCropQuality` is the single
nightly shrink writer), `lat.md/crop-operations.md#Quality grading` (`produceHoldingLoss` prices the
catalog window and pumpkin chilling share; total loss capped at 85 %), `lat.md/weather.md#Daily
weather` (daily temperature/humidity source — see Stage 4).

## Evidence

**source-verified**; no runtime probe.
