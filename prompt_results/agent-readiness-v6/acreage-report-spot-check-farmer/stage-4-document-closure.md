# Stage 4 — Document closure

Close programme documents and prove payment release reads the marker.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `close_program_documents` (programs registry). |
| Reachable | Finance domain, phase `M/A/E`. |
| Executed | `programDocumentClosure` (programs.ts:764) resolves the transitive closure of `requiredDocuments` through `references`; `programDocumentClosureStatus` (line 837) reports missing docs. |
| Effective | `fsaDocumentClosureReady` (line 802) gates ARC/PLC payment (programs.ts:1560) and the readout (`documentsComplete`, fsa.ts:99). Markers are written only by the handler after every required document resolves. |
| Observable/recoverable | Missing-document rejection; readout exposes `documentsComplete`. |
| Settled/durable | `PROGRAM_DOC_FILED_PREFIX` and `PROGRAM_DOCS_CLOSED_PREFIX` markers persist in applications. |
| Repeatable/economical | Marker keys are unique per program id. |

## Per-stage trace

- **Tool/schema:** `close_program_documents {programId?|requiredDocuments?, documents?, references?}`.
- **Handler:** `src/farmbench/tools/registry/programs.ts#programsToolEntries`.
- **Engine mutation:** applications markers (`programDocFiledKey`,
  `programDocsClosedKey`).
- **Scheduler/Night caller:** read by `postFsaArcPlc`.
- **Persisted state/invariants:** applications.
- **Observation/alert:** readout.
- **Ledger/NAV:** gates payment.
- **Source symbol:** `src/farmbench/engine/programs.ts#programDocumentClosure`,
  `#programDocumentClosureStatus`, `#programDocFiledKey`, `#programDocsClosedKey`,
  `#filedProgramDocuments`.
- **Evidence class:** source-verified.

## Notes

`fsaDocumentClosureReady` treats any closed marker for `fsa`, `arc_plc`,
`arc_plc:*`, or a crop-suffixed id as sufficient for that crop
(programs.ts:806-815). A closure recorded under the bare `fsa` id therefore
releases payments for every crop; references are bounded and acyclic by the
`visited` set.

- **Enhancement pass (NEW-01):** the closure is also self-attestable. For a
  known `programId`, `close_program_documents` lets the caller replace
  `requiredDocuments` (registry/programs.ts:1304-1309) and persists the
  caller's `documents` as filed (1335-1356, 1402-1414), so
  `{programId:'arc_plc', requiredDocuments:['x'], documents:['x']}` writes
  `program_docs_closed:arc_plc` without a real acreage report. The acreage
  eligibility gate still blocks payment, but the document gate is unenforced.
  Stage verdict: Partially functional.
