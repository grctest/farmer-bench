# Stage 7 -- Profit

Reconcile waiting, lost work windows, drainage capital/repair, tillage, fuel/wear, compaction
drag and yield against terminal NAV; repeat a wet-spell/reopen cycle and cross a year boundary.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | settlement tools registered |
| Reachable | pass | market/ledger paths |
| Executed | pass | `postLedgerEntry`, `computeNav` callers exist |
| Effective | not verified | no run |
| Observable/recoverable | pass | cost readouts |
| Settled/durable | pass (source) | ledger + NAV |
| Repeatable/economical | **not verifiable** | requires a 365-day run |

## Trace

- Costs: drainage install/repair (`tile-drainage.ts`), tillage fuel/wear
  (`crop-operations.ts`), override uplift (`machinery.ts:214`, `:236`).
- Drag: `compactionYieldFactor` (`soil-grading.ts:221`), waterlogging via
  `drainedWaterloggingFactor` (`tile-drainage.ts:293`).
- Settlement: `postLedgerEntry` (`ledger.ts`), `computeNav` (`scoring.ts`).
- Source symbol: `src/farmbench/engine/scoring.ts#computeNav`.
- Evidence class: **source-verified** for wiring; economic result **not verified**.

## Result

Not verifiable in a source-only audit. Technical support for a repeatable wet-spell/reopen
cycle exists; profitability of the structure-protection strategy is not established by
source, seed 1, or the generic reference year.
