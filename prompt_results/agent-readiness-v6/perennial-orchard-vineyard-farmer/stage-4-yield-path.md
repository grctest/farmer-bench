# Stage 4 — Yield path

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tools: `record_block_yield`, `harvest_perennial_block`.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Advisory history | `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` (line 560) | source-verified | Bounded `MAX_BLOCK_YIELD_HISTORY` (4); advisory entries excluded from biennial mean. |
| Duplicate year | `harvestBlock` (lines 873-882) | source-verified | `ALREADY_HARVESTED` for a real prior yield; skipped/advisory markers do not block. |
| Juvenile gate | `harvestBlock` (lines 863-870) | source-verified | `age = yearIndex - establishedYearIndex + 1`; `age < bearingAgeYears` → `NOT_BEARING`. |
| Quality factor | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` (lines 1275+) | source-verified | Age, prune, load, disease, frost. |
| Lot creation | `harvestBlock` (lines 883-966) | source-verified | `FRUIT-<field>-<year>` lot with grade and book value. |
| Caller yield | `recordBlockYield` marks `advisory: true` | source-verified | Caller-entered yield is history only; the harvest quantity is engine-computed (acres × yieldAtBearing × quality × training). |

## Trace

- Exposed: both entries registered.
- Reachable: `record_block_yield` validates finite `yieldScore` in [0,1] (F17-02 fixed, `PRECONDITION_FAILED` otherwise).
- Executed: harvest appends a fruit lot to inventory; records a non-advisory yield entry.
- Effective: lot quantity and grade derive from the block and clock, never from the caller.
- Observable: `NOT_BEARING`, `ALREADY_HARVESTED`, `DUPLICATE_LOT`.
- **Boundary:** in year 0 the age is 1, so apple (4), grape (3), peach (3) and cherry (5) are all `NOT_BEARING`; only strawberry (1) can harvest.

## Verdict

**Partially functional (source-supported).** The yield path is sound but unreachable in-year for four of five crops (F17-A). Runtime not re-probed.
