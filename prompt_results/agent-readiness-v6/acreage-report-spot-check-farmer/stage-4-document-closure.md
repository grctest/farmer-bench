# Stage 4 — Document closure

**Verdict: partially functional.** Transitive closure, unique markers and payment consumption are real; most document evidence is caller-asserted.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `close_program_documents` (`finance`, M/A/E) accepts `programId` or `requiredDocuments`, plus `documents` and `references` | source-verified |
| Reachable | pass | requires at least one required document | source-verified |
| Executed | pass | handler (`registry/programs.ts:1819-1910`) resolves the closure and writes `program_docs_closed:<id>` and `program_doc_filed:<doc>` markers | source-verified |
| Effective | partial | `acreage_report` counts only with a current-year report; crop proof-of-loss documents need a recorded field event and filed acreage (`unbackedCropProofs`); other documents are accepted from the caller's list (AR-3) | source-verified |
| Observable | pass | missing list returned, duplicate markers avoided, references walked acyclically (`visited` set) | source-verified |
| Settled | pass | FSA payment path requires `fsaDocumentClosureReady` (`programs.ts:1589`); `fsaPaymentReadout` reports the same | source-verified |

## Trace

- Engine: `programDocumentClosure` (`programs.ts:762`), `programDocsClosedKey` (780), `programDocFiledKey` (788), `filedProgramDocuments` (817), `programDocumentClosureStatus` (835), `fsaDocumentClosureReady` (800).
- Tool: `close_program_documents` (`registry/programs.ts:1819`).
- Engine mutation: applications markers; no funds change.
- Scheduler/Night: `postFsaArcPlc` (1589) withholds without the closure marker.
- Persisted state: `applications`.
- Observation: closure status in the FSA readout.
- Ledger/NAV: payment release.

## Notes

`references` is caller-supplied but bounded by the visited set, so cycles terminate. Marker ids are unique by construction. The weakness is that `documents` are names, not engine evidence (AR-3).
