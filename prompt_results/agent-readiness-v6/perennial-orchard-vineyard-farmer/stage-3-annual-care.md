# Stage 3 - Annual care

Verdict: **Fully functional**.

Goal: prune and thin inside wrap-around windows, once per year, with cash cost, crop-load bounds, missed-window alerts and retry without duplicate charges.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tools | `prune_perennial_block` (`src/farmbench/tools/registry/perennial-blocks.ts:242`), `thin_perennial_fruit` (`:299`) | source-verified |
| Engine | `pruneBlock`, `thinFruit` (`src/farmbench/engine/perennial-blocks.ts`) - windowed, annual, paid | source-verified |
| Windows | dormancy/thinning windows per profile; wrap-around handled by `work-window.ts` modulo arithmetic (web plan) and engine window checks | source-verified (doc + symbol) |
| Once per year | annual stamps (`lastPruneYearIndex`-style) refuse a second pass | source-verified |
| Quality effect | `perennialBlockFactor` applies juvenile-age, pruning, crop-load and biennial effects; returns exactly 1 without a block | source-verified |
| Owner hours | `PERENNIAL_OWNER_HOURS` shared with the scheduler's daily cap (`src/farmbench/tools/registry/perennial-blocks.ts`) | source-verified |
| Alerts | `perennialBlockAlerts` surfaces overdue care with next tool | source-verified |
| Retry | a refused pass posts nothing (cash gate before posting) | source-verified |

## Gate results

All applicable gates pass; the window arithmetic is source-derived and the annual stamp prevents duplicate charges.

No findings at this stage.
