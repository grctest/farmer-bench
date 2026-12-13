# Stage 3 - Storage composition

Stage question: does `mycotoxinRiskIndex` combine moisture, temperature and hours into a bounded index from state?

## What works

- The index is a pure bounded function: `wetness = max(0, m - 14)`, `warmth = max(0, T - 10)`, `index = min(100, max(0, wetness * warmth * hours * coefficient))`, where the effective moisture is `min(lot moisture, aeration equilibrium)` when an equilibrium was persisted (`src/farmbench/engine/drying.ts:1331-1374`).
- The coefficient is catalog-derived per crop from the safe-storage moisture and test-weight band, defaulting to `MYCOTOXIN_RISK_COEFFICIENT` = 0.02 (`src/farmbench/engine/drying.ts:1240`, `1300-1329`).
- Field DON composes as a floor through the single authority `donAdjustedMycotoxinRisk` (`src/farmbench/engine/crop-quality.ts:1877-1892`), called inside `mycotoxinRiskIndex` (`src/farmbench/engine/drying.ts:1371-1374`).
- Hours are live state: `wetHoldingHours` is stamped when a wet lot is created (`src/farmbench/engine/drying.ts:1683-1716`) and advanced by the phase window every Night (`src/farmbench/engine/storage-logistics.ts:807-864`; `src/farmbench/engine/market-system.ts:531`), and cleared once the lot is dry (`src/farmbench/engine/drying.ts:430-452`).
- Temperature is state when recorded: `lotBinTemperatureC` reads `binTemperatureC` then `grainTemperatureC` (`src/farmbench/engine/food-safety.ts:278-281`), and aeration/bin entry persist it (`src/farmbench/engine/storage-logistics.ts:93-113`; `src/farmbench/engine/bin-entry.ts:208-240`).
- The threshold is one published constant, `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` = 50, shared by the readout, the sale gate and the elevator (`src/farmbench/engine/drying.ts:1240`).

## What is broken or missing for an AI agent

- **The temperature term is a constant for most lots.** With no recorded `grainTemperatureC`/`binTemperatureC`, `lotBinTemperatureC` returns 20 C (`src/farmbench/engine/food-safety.ts:278-281`); the storage readout and the Night silo-heating estimate use 25 C (`src/farmbench/tools/registry/observability.ts:234`, `286`; `src/farmbench/engine/market-system.ts:573`, `670`). Nothing stamps a harvest-time temperature, so warm wet holding cannot actually be warm until the agent aerates or enters the bin, and a cold snap does not lower the index (F63-2).
- **The index is recomputed with different inputs on different surfaces.** The sales slice and the elevator dockage preview call the curve at a hardcoded 20 C with no profile (`src/farmbench/engine/observe-views.ts:888-896`; `src/farmbench/engine/observe-views-slices.ts:316-321`), while the sale gate, elevator settlement and `get_storage_status` use the recorded temperature and full context (`src/farmbench/engine/drying.ts:1561-1575`; `src/farmbench/tools/registry/logistics.ts:1717-1722`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:587-601`; `src/farmbench/tools/registry/observability.ts:282-310`). The same lot can show two different indexes in the same turn (F63-1).
- **The composition has no counterfactual lens.** Existing paired sale lenses vary grade labels (`13-grain-grade-haircut-farmer`, `15-mycotoxin-phi-downgrade-farmer`, `17-stored-quality-aging-farmer`, `src/farmbench/runner/lifecycle-drivers-environmental.ts:1193-1210`), not moisture/temperature/hours or the DON floor.

## Verdict

The composition is real, bounded and state-driven where state exists; its main gaps are the unrecorded temperature and the parallel, profile-free re-derivation on readout surfaces.
