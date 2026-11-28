# Stage 4: document closure

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `close_program_documents` accepts programId or explicit documents | `close_program_documents` | registered in finance registry | closure markers written | n/a | program seam | n/a | n/a | programs.ts#programDocumentClosure | source-verified |
| Transitive closure and missing-document rejection | `close_program_documents` | closure logic live | guarded mutation | n/a | marker seam | rejection reason | n/a | programs.ts#programDocumentClosureStatus | source-verified |
| Caller lists cannot fabricate evidence | `close_program_documents` | documents/references bounded | guarded | n/a | n/a | n/a | n/a | programs.ts#filedProgramDocuments | source-verified |
| Payment release reads the marker | payment day | `programDocsClosedKey` consumed | guarded payment | Night | marker seam | n/a | payment once | programs.ts | source-verified |

## Complete source trace

`close_program_documents` writes bounded closure markers keyed by program, rejects missing documents, and the payment path reads the closed marker before releasing funds. References are bounded and acyclic; caller-supplied document lists cannot fabricate filed evidence. No new finding for this stage.

## Stage findings

- No new finding.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
