# Stage 4: document closure

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| close_program_documents | close_program_documents | programs.ts:1019; `programId` or explicit requiredDocuments | Writes marker via `programDocsClosedKey` | n/a | applications seam | missing-document code | n/a | programsToolEntries, programs.ts:557,1105 | source-verified |
| Transitive closure and bounds | close_program_documents | `programDocumentClosure` resolves required docs | `filedProgramDocuments` validates known ids | n/a | bounded marker keys | n/a | n/a | programs.ts:539,594 | source-verified |
| Settlement requires closure | Night payment | `postFsaArcPlc` calls `fsaDocumentClosureReady` | Withholds with `FSA_DOCUMENTS_INCOMPLETE` | Night day 215 | no payment marker | notice names close_program_documents | no cash | programs.ts:1285-1296 | source-verified |

## Complete source trace

The prompt asks whether any settlement path actually reads the closure marker. Source confirms it does: `postFsaArcPlc` checks `fsaDocumentClosureReady(apps, crop)` after the spot check and before computing payment, emitting `FSA_DOCUMENTS_INCOMPLETE` with the enabling tool. `programDocumentClosureStatus` has a live caller, and `programDocsClosedKey` is written by the public tool. This is a source-verified positive, not a notice-only seam.

## Stage findings

- No additional stage-specific finding beyond the ranked list.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
