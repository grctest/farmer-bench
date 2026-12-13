# Stage 1 - Orientation

Stage question: does the storage readout expose lot moisture, temperature, wet-holding hours and the heating flag before the Night pass?

## What works

- `get_storage_status` publishes per grain lot `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `mycotoxinRiskIndex`, `siloHeatingRisk`, `nextDaySpoilagePct`, `sampleGradeSuspected` and a `status` band, with the resolved `grainTemperatureC` and an explicit source (`lot_reading` vs `provisional_assumption`) plus a `grainTemperatureBasis` string (`src/farmbench/tools/registry/observability.ts:239-397`).
- The observation storage slice lists stored lots with wet hours, the heating flag, the sample-grade suspicion and an enabling tool per row, and a per-structure `riskSummary` (`src/farmbench/engine/observe-views-slices.ts:130-230`).
- The `SILO_HEATING` notice maps to `manage_storage` (`src/farmbench/engine/observe-alerts.ts:3839`), so the alert is actionable.
- `manage_storage` exposes drying, aeration, bin prep and baits as the mitigation surface (`src/farmbench/tools/registry/storage.ts:2340-2395`).

## What is broken or missing for an AI agent

- **No harvest-time or weather-driven grain temperature.** `grainTemperatureC` is written only by aeration (`src/farmbench/engine/storage-logistics.ts:93-113`) and bin entry (`src/farmbench/engine/bin-entry.ts:208-240`); every other lot reads a provisional 25 C in the Night pass and storage readouts (`src/farmbench/engine/market-system.ts:573`, `670`; `src/farmbench/tools/registry/observability.ts:234`, `286`) or 20 C in the sale gate (`src/farmbench/engine/food-safety.ts:278-281`). Ambient warmth - the lens's weather driver - never reaches the lot (SH-3, SH-5).
- **The readout and the Night predicate can disagree on unbinned oilseed.** Both classify oilseed from `storageQuality.handlingClass`, which is stamped only at bin entry (`src/farmbench/tools/registry/storage.ts:375-398`, `2515-2520`); a wet canola lot still staged after harvest has a wet clock but no handling class, so both use the grain gate (20%/24 h) instead of the oilseed gate (15%/12 h) (SH-1).
- **Staged wet lots are absent from the storage slice.** `grainStorageView` lists only lots with a `storageStructureId` (`src/farmbench/engine/observe-views-slices.ts:159`), while the Night pass shrinks unstored wet lots (`src/farmbench/engine/market-system.ts:600-650`). The agent sees no heating row for the lots losing bushels; it only sees the post-hoc notice (SH-2).
- **The structure summary's `wetHolding` flag means "has a limit", not "at the limit"** (`src/farmbench/engine/observe-views-slices.ts:151-154`), so it cannot distinguish a safe wet lot from one past its window (SH-6).

## Verdict

Mostly exposed: moisture, wet hours, temperature with a labelled basis and the heating flag are readable. The gaps are the constant provisional temperature and the unbinned/staged coverage.
