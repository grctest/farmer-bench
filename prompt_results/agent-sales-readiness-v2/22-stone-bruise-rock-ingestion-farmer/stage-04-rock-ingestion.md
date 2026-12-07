# Stage 4 - Rock ingestion

Trace `rockIngestionOutcome`; does hitting rock without a trap cause real damage and repair cost?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Outcome | damage bill + downtime unless trap engaged | `src/farmbench/engine/harvest.ts:517-528` | source-verified |
| Inputs | `trapEngaged`, `rockPresent` from stone load | `src/farmbench/engine/crop-completion-harvest.ts:857-864` | source-verified |
| Repair posting | debit `repairs`, credit `cash` | `src/farmbench/engine/crop-completion-harvest.ts:322-339` | source-verified |
| Condition loss (stone) | `withRecomputedResale(machine, condition - lossPct)` | `src/farmbench/engine/crop-completion-harvest.ts:305-319` | source-verified |

## Trace

An uncaught rock strike produces a non-zero damage cost that is posted to the ledger and removes
cash, and the downtime days feed the machine's `outOfService` seam. An engaged trap returns zero
damage and zero downtime.

## Verdict

Fully functional.
