# Stage 2 — Lines

Question: are `PROCESSING_LINES` the real published yields, costs, prices and shelf-life bands in use?

## What works

- **source-verified** `PROCESSING_LINES` (`src/farmbench/engine/value-added-processing.ts:56-...`) is a typed table with `capitalCents`, `capacityKgPerDay`, `labourMinutesPerKg`, `energyCentsPerKg`, `yieldRatio`, `shelfLifeDays`, `grade`, `inputProductId`/aliases and `salePriceCentsPerKg` for cheese, butter, canning and other lines.
- **source-verified** The same table feeds the processing engine (batch creation uses yield, capacity, labour, energy, shelf life) and the observation catalog (`observe-alerts.ts:2417`).
- **source-verified** `isProcessingLineId` guards product ids, and `finishedGoodPriceCentsPerKg` reads `PROCESSING_LINES[kind].salePriceCentsPerKg` (`value-added-processing.ts:206-214`).
- **source-verified** The state invariant bounds the number of lines and validates the seam (`invariants-extra.ts:946`).

## What is broken

- **source-verified** The table is engine code, not catalog or provisional-register data. Unlike fish or grain prices, there is no `PROVISIONAL_REGISTER` row and no calibration band for each finished-good price, so the published price cannot be edited without a code change and is not provenance-tracked.

Fix: move the line economics into a catalog domain (or the provisional register) with a calibration band per price.
