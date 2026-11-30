# Stage 4: document closure (acreage-report spot-check, v6 re-run)

**Verdict:** Functional (source-only). Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `close_program_documents` | `tools/registry/programs.ts#programsToolEntries` | accepts `programId` or explicit `requiredDocuments` + `documents`/`references` | source-verified |
| Executed | `programDocumentClosure`, `programDocumentClosureStatus`, `filedProgramDocuments` | `engine/programs.ts` | transitive closure, missing-doc rejection, unique markers | source-verified |
| Effective | key helpers | `programDocFiledKey`, `programDocsClosedKey` | bounded/acyclic references | source-verified |
| Settled | payment-release marker | `postFsaArcPlc` / finance settlement reads closure | payment requires closure | source-verified |

## Trace

`close_program_documents` validates a known `programId` or an explicit required-document list, computes transitive closure via `programDocumentClosure`, rejects missing documents without mutation, and writes unique filed/closed markers. Caller-supplied document lists cannot fabricate evidence because `filedProgramDocuments` reads persisted rows. The payment-release path reads the closure marker before posting cash. No open finding at this stage.

Finding link: none.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `FSA_ENROLMENT_DEADLINE_DAY`, `fsaSignupOpen`, `fsaElectionDayFor`, `fsaPaymentReadout#acreageSpotCheck`, `programDocumentClosure`, `programStackingConflict`, `fsaReceivableValuation`. Historical stage analysis above is retained.
