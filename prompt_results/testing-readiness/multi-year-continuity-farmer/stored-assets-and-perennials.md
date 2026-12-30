# Stored assets and perennials

## Scope

Stored-quality aging across seasons, shelf/root holding windows, aeration expiry, perennial juvenile → bearing progression, and bounded yield history.

Docs: `lat.md/crop-operations.md#Crop operations#Hauling and storage`, `lat.md/crop-operations.md#Crop operations#Quality grading`, `lat.md/crops.md#Crops and soil#Orchard and perennial husbandry`, `lat.md/land-water.md#Land, leases, and water#Crop history and rotation`, `lat.md/crops.md#Crops and soil#Crop quality and rotation memory`.

Source: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/crop-quality.ts#rootHoldingWindowStatus`, `src/farmbench/engine/crop-quality.ts#produceHoldingWindowStatus`, `src/farmbench/engine/storage-logistics.ts#expireAerationEquilibria`, `src/farmbench/engine/storage-logistics.ts#validAerationEquilibriumPct`, `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`, `src/farmbench/engine/perennial-blocks.ts#recordBlockYield`, `src/farmbench/engine/perennial-blocks.ts#perennialBlockView`, `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts`, `src/farmbench/engine/field-history.ts#withFieldHistoryOncePerCropYear`.

## What persisted / what reset

| Behaviour | Result | Evidence |
|---|---|---|
| Stored quality ordinal | `advanceStoredCropQuality` uses `currentOrdinal = yearIndex*365 + day` and `storedOrdinal = storedYearIndex*365 + storedDay`; years do not reset the age | `source-verified`, `runtime-probed` |
| Cross-year root loss | Sugar-beet lot stored `0/350` aged at `1/15` produced `elapsed = 30` days and `storageLossPct = 0.12`, quantity 1000 -> 880 | `runtime-probed` |
| Grain / malting / feed regrading | `grainGradeAfterStorageDays` receives full `elapsed`; germination decay uses elapsed days; no year-boundary reset | `source-verified` |
| Produce/root holding windows | `rootHoldingWindowStatus` / `produceHoldingWindowStatus` compute `(clock.yearIndex - storedYear)*365 + day - storedDay` | `source-verified` |
| Aeration equilibrium expiry | `expireAerationEquilibria` builds `today` with `absoluteRunDay` and compares to the stamped absolute day over `14` days | `source-verified` |
| Perennial age | `perennialBlockFactor` computes `age = max(1, clock.yearIndex - establishedYearIndex + 1)`; age advances deterministically | `source-verified` |
| Perennial factor range | Factor starts at `0.25 + age / (bearingAgeYears*1.5)`, applies prune/load/frost/disease/biennial modifiers, clamped `[0.6, 1.2]` | `source-verified` |
| Perennial yield history | `recordBlockYield` appends once per year and slices to `MAX_BLOCK_YIELD_HISTORY = 4`; skipped-year backfill is bounded and non-harvest | `source-verified` |
| Perennial health / rotation memory | `fieldHistory` is bounded to four seasons; `rotation` reads prior `yearIndex`; no reset found | `source-verified` |
| Perennial horizon readout | `PERENNIAL_RUN_HORIZON_YEARS = ceil(365/365) = 1`; `perennialBlockView` reports `bearsWithinHorizon` / `paybackBeyondHorizon` against one year even in a 2–3 year run | `source-verified`, `runtime-probed` |

Runtime probe: stored-quality aging produced the expected cross-year loss. Source math: at age 3 a peach block has `yearsToBearing = 0`, but `perennialBlockView` still computes `bearsWithinHorizon` against the fixed one-year constant, so a 3-year run reports it as beyond horizon.

## Findings for this area

- **Medium — perennial horizon readout fixed at one year.** `perennialBlockView` uses `PERENNIAL_RUN_HORIZON_YEARS = 1` for `bearsWithinHorizon` and `paybackBeyondHorizon`, and `get_perennial_status` surfaces that warning. A 3-year run is still judged against a 365-day horizon. Fix is F3 in [findings-and-fixes.md](findings-and-fixes.md).
- **No state reset found** for stored quality, aeration, perennials, yield history, or rotation history at the year boundary.

## Runtime status

- `bun test tests/unit/engine/perennial-blocks.test.ts` — pass.
- `bun /tmp/multiyear_probe.ts` — stored-quality output recorded in [verification.md](verification.md).

