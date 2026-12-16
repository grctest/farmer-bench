# Stage 3 - Wet-ground compaction uplift

## What works (source-verified)

- `src/farmbench/engine/soil-grading.ts#compactionUplift` is called from
  `src/farmbench/engine/crop-operations.ts` line 458 for field operations, so
  working wet ground raises persisted compaction.
- `#compactionYieldFactor` maps compaction 0..1 to a yield factor floored at
  0.75 (up to 25% loss), and it is folded into
  `#soilGradingQualityFactor` at harvest (`crop-completion-harvest.ts` line 918).
- Deep compaction carryover persists across the year boundary with an explicit
  advisory/projection split (`DEEP_COMPACTION_CARRYOVER_ID`,
  `deepCompactionCarryoverAlerts`) and an enabling tool.

## Gaps for an agent

- The uplift is applied on operations, but the agent-visible warning ("this pass
  will compact") is not part of the pre-flight work-order result; the field read
  shows current compaction only (Low).
- Compaction relief is slow (freeze-thaw and biology at 0.999/night in the
  agronomy pass), so damage is effectively permanent within one 365-day run -
  correct but worth stating in the readout (Low).

## Verdict

**Exposed, reachable and functional**: wet work really compacts and really
costs yield.
