# Stage: stored quality, perennials and rotation memory

Aging of stored lots and perennial block development across year boundaries.
Runtime not re-probed; source-verified.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | `advanceStoredCropQuality`, `perennialBlockFactor`, `recordBlockYield` |
| Reachable | Yes | agronomy Night pass and harvest paths call them |
| Executed | Not re-probed | No runtime probe authorized |
| Effective | Source-verified | ordinal math spans years; age from `yearIndex` |
| Observable | Yes | `perennialBlockView`, field status |
| Settled/durable | Source-verified | persisted on the field/storage seams |
| Repeatable | Source-verified | deterministic from clock + seed |

## Trace

- **Stored quality:** `advanceStoredCropQuality` is at
  `src/farmbench/engine/crop-quality.ts:1218`. It computes
  `currentOrdinal = clock.yearIndex * 365 + clock.day` (`:1223`), and flower
  lots compare against `storedYearIndex * 365 + storedDay` (`:1241`). Aging thus
  continues across the year boundary instead of resetting. Live caller:
  `src/farmbench/engine/agronomy.ts:2139`.
- **Perennials:** `perennialBlockFactor` (`src/farmbench/engine/perennial-blocks.ts:1275`)
  derives age as `clock.yearIndex - establishedYearIndex + 1` (`:1284`), applies
  prune-window, crop-load, frost-injury, disease and biennial-bearing effects,
  and clamps to 0.6–1.2 (`:1317`). `recordBlockYield` appends one record per
  year and trims to `MAX_BLOCK_YIELD_HISTORY` (`:560-599`), so juvenile →
  bearing transitions accumulate bounded history.
- **Rotation memory:** field-history carry-over markers are derived from
  persisted history rows (`carryOverFieldMarkers`,
  `src/farmbench/engine/scheduler/carry-over.ts:37-69`), and intercropping
  amendments persist across year boundaries per `lat.md/crops.md:101`.
- **Ledger/NAV:** established blocks contribute to NAV and are harvestable
  (`lat.md/crops.md:89`); stored quality affects saleable grade, hence
  liquidation value.
- **Evidence class:** source-verified.

## Notes

- `perennialBlockFactor` uses `Math.max(1, ...)` so a block established in year
  0 has age 1, not 0; the juvenile factor is `0.25 + age / (bearingAge * 1.5)`.
- Biennial suppression uses the full retained history's mean, so an old high
  year keeps influencing the alternate-year decision until it ages out of the
  bounded history.
