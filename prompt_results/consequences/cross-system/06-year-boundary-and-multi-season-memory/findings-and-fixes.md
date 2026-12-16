# Findings and fixes - year boundary and multi-season memory

## Resolved since prior audit
No prior cross-system audit exists. Adjacent `crops/`, `animals/` and `equipment/` audits are historical only. Nothing to mark resolved.

## F-06-01 - High - disclosed deep-compaction persistence is never applied at the boundary
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` + `#DEEP_COMPACTION_ANNUAL_PERSISTENCE` (0.9); only caller `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts`; NAV reader `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (line ~609).
- **Persisted before/after**: `field.deepCompaction` identical at day 365 and day 1 next year.
- **Ledger/NAV effect**: the soil NAV sub-bucket keeps pricing the undecayed value (up to 8% drag) while the alert says it carried at 90%/year.
- **Exact fix**: add a once-per-crop-year boundary writer applying the carried factor to `field.deepCompaction` (stamp `deepCompactionCarriedYearIndex`), or relabel the alert as advisory and drop `settlementInput: true`.
- **Negative regression**: set 0.5, cross a crop year -> persisted 0.45 (one application), NAV reflects it, and a second crossing applies once more.
- **Positive regression**: deep rip lowers the field value in the same year and the alert shows the same number NAV uses.

## F-06-02 - High - missed waste collection is not read after year rollover
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` same-year guard; `src/farmbench/engine/automation.ts`; `src/farmbench/tools/registry/operations.ts`; permitted stale record in `src/farmbench/engine/state/invariants-waste.ts`.
- **Persisted before/after**: no new marker, notice or ledger row after rollover.
- **Exact fix**: absolute-ordinal due calculation (`absoluteRunDay(lastCollectionYearIndex, lastCollectionDay) + interval`) and marker by due ordinal.
- **Negative regression**: last pickup year 0 day 360, roll to year 1 day 10 -> exactly one missed notice and fine.
- **Positive regression**: collect on the due day -> no notice/fine.

## F-06-03 - Medium - health episode not re-bound on herd replacement
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps`, `#activeMaterialVectorEpisode`; consumer `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- **Exact fix**: re-key open episodes to the replacement herd id (preserve `startedYearIndex`/`startedDay`/`materialLotId`).
- **Negative regression**: confirmed episode, replace herd, advance 20 days -> `QUARANTINE_BLOCK`.
- **Positive regression**: clearance -> sale allowed once the marker ages out.
