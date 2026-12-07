# Stage 3 — Annual care

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tools: `prune_perennial_block`, `thin_perennial_fruit`.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Wrap-around window | `src/farmbench/engine/perennial-blocks.ts#inWindow` (lines 322-325) | source-verified | Handles start>end dormancy windows. |
| Prune handler | `src/farmbench/engine/perennial-blocks.ts#pruneBlock` (line 431) | source-verified | Dormant-window check, cash cost, annual stamp, clears frost injury. |
| Thin handler | `src/farmbench/engine/perennial-blocks.ts#thinFruit` (line 478) | source-verified | Crop-load bounds, window, cash cost. |
| Once-per-year | `lastPruneYearIndex` consumed in `perennialBlockFactor:1286` | source-verified | Missing prune year applies a 0.85 drag. |
| Missed-window alerts | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` (line 1395) | source-verified | Alerts on care windows. |
| Retry safety | registry `prune_perennial_block`/`thin_perennial_fruit` | source-verified | Rejected outside window / when stamped; no duplicate charge on rejection. |

## Trace

- Exposed: one entry per action.
- Reachable: block required; inside published window; cash for the per-acre cost.
- Executed: mutates block stamps and posts ledger cash for the pass.
- Effective: prune clears frost injury and restores the factor; thin adjusts crop load.
- Observable: window and precondition codes.
- Repeatable: annual stamps reset per year; wrap-around handled by `inWindow`.

## Verdict

**Fully functional (source-supported).** Windows, annual gates, cash costs and load
bounds are enforced. Runtime not re-probed.
