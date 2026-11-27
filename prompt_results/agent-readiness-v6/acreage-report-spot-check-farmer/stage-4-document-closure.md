# Stage 4 — Document closure — acreage-report spot-check

## Stage verdict

Partially functional.

## Scope

`close_program_documents` accepts a known `programId` or explicit `requiredDocuments`, plus `documents` and `references`; trace transitive closure, missing-document rejection, filed/closed markers, duplicate IDs and whether any settlement path requires the marker before releasing payment.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `close_program_documents` `programs.ts:927-960`, M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | `programId`, `requiredDocuments`, `documents`, `references` admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs` | Enforced | source-verified |
| Handler | `programDocumentClosureStatus` `programs.ts:978`; markers `:996-999` | Real handler | source-verified |
| Engine mutation | `programDocFiledKey` `:556`, `programDocsClosedKey` `:548` written | Mutates | source-verified |
| Scheduler / Night caller | payment Night pass does not read the marker | Missing | source-verified |
| Persisted state / invariants | marker keys in program state | Guarded | source-verified |
| Observation | closure status readout | Observable | source-verified |
| Ledger / NAV / scoring | no payment gate on closure marker | Absent | source-verified |

## Positive path

`programDocumentClosure` (`programs.ts:530`) computes required documents; `filedProgramDocuments` (`:564`) reads filed keys, and `close_program_documents` writes unique filed/closed markers with missing-document rejection.

## Negative / guard path

`programDocumentClosureStatus` has no caller in `postFsaArcPlc` (`programs.ts:1114`) or `fsa.ts`, so a payment can release without a closed-document marker. The closure tool is a bookkeeping surface, not a payment gate.

## Exact citations

- `src/farmbench/tools/registry/programs.ts#close_program_documents` (`:927`)
- `src/farmbench/engine/programs.ts#programDocumentClosure` (`:530`)
- `src/farmbench/engine/programs.ts#programDocumentClosureStatus` (`:582`)
- `src/farmbench/engine/programs.ts#programDocFiledKey` (`:556`)
- `src/farmbench/engine/programs.ts#programDocsClosedKey` (`:548`)
- `src/farmbench/engine/programs.ts#postFsaArcPlc` (`:1114`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| AR-04 | Medium | No settlement path requires the document-closure marker before payment. |
