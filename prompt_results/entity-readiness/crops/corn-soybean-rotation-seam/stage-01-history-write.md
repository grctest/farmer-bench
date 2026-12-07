# Stage 1 – History write

**Stage question:** Does `withFieldHistory` write one record per crop year, and do `cropHistorySequence` and `yearsSinceHistoryCrop` survive the year boundary?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass – history is engine state, not a tool | source-verified |
| Reachable | Pass – written at planting and harvest | source-verified |
| Executed | Pass – live callers write history | source-verified |
| Effective | Pass – sequence and years-since read persisted rows | source-verified |
| Observable & recoverable | Pass – rotation warnings cite reasons | source-verified |
| Settled & durable | Pass – bounded four rows persist across years | source-verified |
| Repeatable & economical | Pass – idempotent per crop-year | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| `withFieldHistory` appends and slices to 4 | `field-history.ts:23-40` | SV | bounded |
| `cropHistorySequence` | `field-history.ts:92` | SV | oldest-first |
| `yearsSinceHistoryCrop` | `field-history.ts:100` | SV | year-index based |
| Idempotent once-per-year writer | `field-history.ts:43,82` | SV | no dup rows |
| Harvest write caller | `crop-completion-harvest.ts:159-160` | SV | live |
| Completion write caller | `crop-completion.ts:1562` | SV | live |
| Cover-credit write caller | `crop-operations.ts:1432-1438` | SV | live |

## Trace

Harvest completion → `withHarvestHistoryOncePerCropYear` (`crop-completion-harvest.ts:146-165`) → `hasHistoryRecordForCropYear` guard → `withFieldHistory(field, cropId, yearIndex, yieldPerAcre)` → persisted `FieldState.fieldHistory` → next season's `cropHistorySequence`/`yearsSinceHistoryCrop` → rotation and penalty.

## Source-verified specifics

- History is bounded to four seasons (`slice(-4)`), which is the "documented bounded" behaviour the prompt's caveat says was resolved.

## Gaps

- No multi-year run; year-boundary persistence is inferred from state shape, not executed.
