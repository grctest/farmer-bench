# Stored quality

**Classification: GUARDED.** Stored-crop aging and rotation memory use year-indexed ordinals and continue correctly across the boundary.

Intent: `lat.md/crop-operations.md#Crop operations#Hauling and storage`, `lat.md/crops.md#Crops and soil#Crop quality and rotation memory`, `lat.md/crop-operations.md#...#Quality grading`, `lat.md/persistence.md` for lot provenance.

## What persists vs resets

| Item | Persisted / reset | Evidence |
|---|---|---|
| Stored lot quality record | Persists in `inventory` across years | `src/farmbench/engine/crop-quality.ts:406#advanceStoredCropQuality`; single session in `runScriptedFarmYears` |
| Aging clock | **Monotonic across years** | `crop-quality.ts:410` `currentOrdinal = clock.yearIndex*365 + clock.day`; `:422` `storedOrdinal` same basis; probe y0 d350 → y1 d10 gives continuous loss |
| Spoilage / shelf life | Accrues continuously; capped at 0.95 | `crop-quality.ts:425-432` monthly loss bands `[0.01,0.12]`, `targetLoss = 1-(1-monthlyLoss)^(elapsed/30)`, `previousLoss` clamped to 0.95 |
| Quantity / value shrink | Quantized and lot removed when empty | `crop-quality.ts:437-443` rounds `quantity`/`valueCents` and drops lots with `quantity <= 0`; consistent with Tier-0 safe-integer fix in `agent-readiness/implementation-status.md:80` |
| Nightly application | Runs every night, including year-boundary nights | `src/farmbench/engine/agronomy.ts:1026-1029` calls `advanceStoredCropQuality` when `phase === 'night'` |
| Rotation memory | Year-indexed history persists | `crop-quality.ts:458#ROTATION_INTERVAL_YEARS`, `:271#refinedRotationQualityFactor`; `src/farmbench/engine/field-history.ts:2,77` consumes the same interval table; `lat.md/land-water.md#Land, leases, and water#Crop history and rotation` |

## Reality check

The ordinal basis (`yearIndex*365 + day`, one-based within year) has no rollover discontinuity: y0 d365 = 365, y1 d1 = 366. This is the *opposite* of the crop-year-day bug in work orders and upkeep (which use bare `clock.day`), so the two patterns must not be conflated. No off-by-one was found here.

The one caveat is that `weatherForRunDay`/`dailyWeather` are not year-addressed (see `clock-year-rollover.md`), so storage spoilage that reacts to weather (aeration, wet holding) will see repeated day-of-year weather across years except when a climate regime applies. That is a weather-addressing limitation, not a flaw in `advanceStoredCropQuality` itself.

## Runtime evidence

`stored y0 d350 → y0 d360`: quantity 1000→958, lossPct 0.0417. `→ y1 d10`: 899, 0.1010. `→ y1 d350`: 211, 0.7889. Continuous across the boundary; no reset.

## Cross-relevance

No readiness folder records a stored-quality continuity defect. `agent-readiness-v2/root-crop-storage-farmer/findings-and-fixes.md` covers the `store_root_crop` unit-mismatch (t→cwt) and storability metadata — a separate setup issue, not year-boundary aging. `lat.md/crop-operations.md:23,29` and `lat.md/crops.md:35` describe the intended behavior, which matches the code.
