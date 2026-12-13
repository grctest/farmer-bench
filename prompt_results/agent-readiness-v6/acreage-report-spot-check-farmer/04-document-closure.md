# Stage 4 - Document closure

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** Transitive closure, missing-document rejection, unique markers and the payment-gate read are real. But the documents the caller lists are persisted as filed evidence for any id that is not the acreage report or a crop proof-of-loss, so the closure can be satisfied by assertion.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `close_program_documents` | order 27.4, finance, M/A/E | programs entry | writes markers | - | applications | - | - | `tools/registry/programs.ts:1818-1985` | source-verified |
| Executed | closure | - | `programDocumentClosure` | none | - | - | - | - | `programs.ts:761-776` | source-verified |
| Executed | required set | - | definition or caller list | - | - | - | `VALIDATION_ERROR` when empty | - | `registry/programs.ts:1826-1857` | source-verified |
| Effective | acreage check | - | current-year report required | - | - | `acreage_report:` key | `MISSING_DOCUMENT` | - | `registry/programs.ts:1865-1905, 1920-1940` | source-verified |
| Effective | crop proof | - | `unbackedCropProofs` | - | - | field event + report | `NO_LOSS_RECORD` | - | `registry/programs.ts:1878-1895` | source-verified |
| Effective | filed markers | - | `programDocFiledKey` | pushes markers | - | `program_doc:` | - | - | `registry/programs.ts:1940-1955`; `programs.ts:787-792` | source-verified |
| Effective | closure marker | - | `programDocsClosedKey` | pushes marker | - | `program_docs_closed:` | - | - | `registry/programs.ts:1944-1952`; `programs.ts:779-784` | source-verified |
| Consumer | FSA payment gate | - | `fsaDocumentClosureReady` | - | `postFsaArcPlc` | - | `FSA_DOCUMENTS_INCOMPLETE` | gates cash | `programs.ts:795-813, 1588-1604` | source-verified |
| Executed | missing | - | `programDocumentClosureStatus` | - | - | - | `MISSING_DOCUMENT` with list | - | `programs.ts:834-851` | source-verified |

## Trace

- `close_program_documents` resolves required documents from a known program id or the caller's `requiredDocuments`, merges caller `references`, and computes the transitive closure (`registry/programs.ts:1826-1875`; `programs.ts:761-776`).
- Caller `documents` are filtered: `acreage_report` counts only with a current-year filed report; crop proof-of-loss docs need a recorded field event and filed acreage (`registry/programs.ts:1876-1895`).
- The filed set is existing persisted `program_doc:` entries plus submitted documents, and the closure must be complete (`registry/programs.ts:1896-1919`).
- FSA/ARC closure additionally requires the acreage report; then `program_doc:` and `program_docs_closed:` markers are appended uniquely (`registry/programs.ts:1920-1955`).
- `postFsaArcPlc` refuses payment unless `fsaDocumentClosureReady` finds a closure marker (`programs.ts:1588-1604`).

## Findings

- **AC-02 (High).** Any non-acreage, non-crop-proof document id supplied by the caller is accepted into `programDocFiledKey` and then closes the gate (`registry/programs.ts:1876-1955`). A caller can fabricate `conservation_plan`, `deed` or any other prerequisite. Fix: validate each submitted document against an engine evidence source or a closed catalog of documents with state-derived proof.
- **AC-09 (Low).** Caller `references` can add arbitrary closure nodes (bounded only by the 64 KiB argument cap) (`registry/programs.ts:1848-1862`). Fix: bound depth/nodes and reject references for unknown documents.
