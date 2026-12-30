# Stage 7 — Nightly decay and shelf life

## Question

Do `advanceProcessingNight` and `advanceStoredCropQuality` advance shelf life and decay
from persisted holding conditions, store the result on the batch/lot, hold grade in a cool
packed lot, slide a warm lot to cull, and flow decay into `settledLotPriceCents`?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Vase-life decay | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (`:1319`) | source-verified | for ornamental lots, reads persisted `flowerQuality`, cooler temp/RH or no-cooler defaults; writes `grade`, `quantity`, `valueCents`, `lastFlowerDecayOrdinal` |
| Decay curve | `flower-quality.ts#advanceFlowerQuality` (`:276`) | source-verified | monotonic; steps at 65 %/35 % initial vase life or 25 %/45 % damage; cull at 0 vase life or 75 % damage |
| Night caller (lots) | `agronomy.ts:2401` when `phase === 'night'` | source-verified | live caller on every Night |
| Graded flower shelf life | `postharvest.ts#advancePostharvestNight` (`:759`) | source-verified | ages lots stamped by `processHarvestLot`; after `gradedShelfLifeDays = 7` (flat) writes down 60 % and sets `gradedSpoiled` |
| Night caller (graded) | `labor-system.ts:567` | source-verified | called every Night |
| Finished-good decay | `value-added-processing.ts#advanceProcessingNight` (`:1299`) | source-verified | ages batches using `effectiveShelfLifeDays` (temperature-scaled by holding structure 1.5/1.2/1/0.75); write-down 60 %; `spoiled` latch; expiry notices |
| Night caller (batches) | `labor-system.ts:565` | source-verified | called every Night |
| Double clock on graded flowers | `advanceStoredCropQuality` + `advancePostharvestNight` | source-verified | a `-GRADED` ornamental lot has `handlingClass 'ornamental'` and is **not** `processed_*`, so it runs the vase-life decay **and** the 7-day graded expiry (FG-04) |
| Price consumption | `market-sale-paths.ts#settledLotPriceCents` | source-verified | `qualityAdjustedPriceCents` uses the decayed `grade`, so grade slide lowers sale price; graded expiry blocks sale via `gradedLotSaleGate` |
| Spoilage sale gate | `value-added-processing.ts#gradedLotSaleGate` (`:486`) / `#finishedGoodSaleGate` (`:667`) | source-verified | `EXPIRED_PRODUCT`/`WITHDRAWAL_ACTIVE` block at every outlet |

## Trace

- A cool-held flower lot has a long vase life; a warm lot decays faster and steps down the
  `FLOWER_GRADES` ladder to `cull`, and its `settledLotPriceCents` falls with the grade.
- The same graded flower lot also hits the flat 7-day graded expiry, whose clock ignores the
  cooler temperature — so the cooler gives no shelf-life extension to the graded lot and both
  write-down paths can fire (FG-04).

## Status

- **Outcome: partially functional** — nightly decay is live and state-derived, but the
  graded flower lot carries two independent clocks and the graded shelf life is
  temperature-blind (FG-04).
- Evidence class: `source-verified` only; runtime unprobed.

