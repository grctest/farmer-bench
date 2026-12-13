# Stage 6 - Documents and programs

**Verdict: Executed and Effective in source for the closure gate; rejection recovery partly verified.**

`close_program_documents` resolves a programme definition (disaster, cost-share or FSA) into its transitive required-document closure and records a closure marker only when every document is on file. Crop proof-of-loss documents are refused without a recorded field event and this year's acreage report, and acreage-report submissions are only counted when the current year's report exists.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `close_program_documents` | `programs.ts:1818` | source-verified |
| Reachable | known `programId` or explicit `requiredDocuments` | `VALIDATION_ERROR` when neither (`programs.ts:1855-1866`) | source-verified |
| Executed | closure resolution | `programDocumentClosure(requiredDocuments, references)` (`programs.ts:1907-1910`) | source-verified |
| Effective | acreage evidence is current-year | `parseAcreageReportKey` + `yearIndex === state.clock.yearIndex` (`:1912-1922`) | source-verified |
| Effective | unbacked crop proofs refused | `unbackedCropProofs` → `NO_LOSS_RECORD` (`:1923-1936`) | source-verified |
| Observable | rejection lists missing crops | `data.crops` (`:1931-1934`) | source-verified |
| Program status | FSA/CRP/disaster/eco readouts | `programsToolEntries` (`programs.ts`), `get_disaster_aid_status` → `disasterAidStatus`, `get_fsa_payment` valuation | source-verified (entries) |
| Settled | documents are markers, not cash | no ledger post in the closure branch | source-verified |
| Repeatable | re-closure is idempotent | marker recorded in applications | source-verified (by construction) |
| Runtime | a season of programme paperwork | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Cannot close with an unbacked crop proof | `unbackedCropProofs` (`programs.ts:1923-1936`) | source-verified |
| Cannot claim acreage from a prior year | `hasCurrentYearAcreageReport` (`:1912-1922`) | source-verified |
| Required-document set is transitive | `programDocumentClosure` (`:1907-1910`) | source-verified |
| Signup window can be enforced on CRP | `programsToolEntries` redirect + published signup window (`compliance-trade#Finance, certification and program authority`) | source-verified (code presence) |
| Rejection names the missing crops | `data.crops` | source-verified |

## Gaps

- The exact rejection code set for every programme document type was not enumerated; only `NO_LOSS_RECORD` and `VALIDATION_ERROR` were traced. Marked not fully verified rather than passed.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
