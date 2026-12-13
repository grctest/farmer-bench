# Stage 1 - History write

Verdict: **Fully functional**.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `withFieldHistory` writes one record per crop year | source-verified | `src/farmbench/engine/field-history.ts:27-49` |
| A year already present is replaced, not appended (one row per year) | source-verified | `field-history.ts:31-48` |
| The series is bounded to four seasons | source-verified | `field-history.ts:48` (`history.slice(-4)`) |
| `cropHistorySequence` reads the series | source-verified | `field-history.ts:108-112` |
| `yearsSinceHistoryCrop` returns null on new ground and non-negative years otherwise | source-verified | `field-history.ts:116-132` |
| History persists on the field across the year boundary | source-verified | `FieldState.fieldHistory` (`src/farmbench/engine/state/field-state.ts:142`), part of persisted farm state |
| Invariants enforce cap, sorted years and one row per year | source-verified | `src/farmbench/engine/state/invariants-extra.ts:2147-2175` |
| Live writers at harvest, final cut, cover termination, perennial blocks and zone merge | source-verified | `src/farmbench/engine/crop-completion-harvest.ts:145-170` (`withHarvestHistoryOncePerCropYear`), `src/farmbench/engine/crop-completion.ts:1559`, `src/farmbench/engine/crop-operations.ts:1490`, `src/farmbench/engine/perennial-blocks.ts:1419`, `src/farmbench/engine/crop-zone-commit.ts:226-231` |
| Planting does not write a history row | source-verified | no `withFieldHistory` caller in the planting path; `withPlantingHistoryQuality` is the only planting-side writer and has no production caller |

## Complete trace

- **Public tool/action and schema**: history is written implicitly by harvest/termination tools (for example the harvest completion path), not by a dedicated history tool.
- **Registration/availability**: standard crop-work tools.
- **Handler**: harvest/final-cut/terminate handlers call the history writers.
- **Engine mutation**: `withFieldHistory` / `withFieldHistoryOncePerCropYear` / `withHarvestHistoryOncePerCropYear`.
- **Scheduler/Night caller**: the scheduler completes the work orders that trigger these writes.
- **Persisted state and invariants**: `FieldState.fieldHistory` and `zoneHistories` (`field-state.ts:142-150`); `assertHistoryAndGradedLots` (`invariants-extra.ts:2136-2200`).
- **Observation/alert**: history is surfaced in field readouts (`src/farmbench/tools/registry/observability.ts:1117`).
- **Ledger/NAV settlement**: none.

## Notes

No finding: the write is year-authoritative, bounded and validated. CS-03 records the cover-crop overwrite consequence.
