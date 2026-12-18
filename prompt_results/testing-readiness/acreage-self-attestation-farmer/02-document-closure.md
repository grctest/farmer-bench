# Document closure

Design: `lat.md/information-programs.md#Programs` - the FSA document closure route
requires a persisted current-year acreage report; caller-supplied document names alone
cannot attest one. `lat.md/compliance-trade.md#Documents and label constraints` - only
state-backed documents are authoritative.

## Source evidence

- `programDocumentClosure` (`src/farmbench/engine/programs.ts:788-803`) walks the
  transitive closure of a required-document list over caller references.
- `close_program_documents` (`src/farmbench/tools/registry/programs.ts:1842-2008`):
  - `requiredDocuments` come from the program definition when known, else from the
    caller (`programs.ts:1855-1866`);
  - `references` come from the caller (`programs.ts:1878-1891`);
  - `documents` come from the caller and are treated as filed
    (`programs.ts:1892-1937`);
  - state checks: `acreage_report` only if a current-year report is persisted
    (`programs.ts:1903-1910`), and `proof_of_loss_<crop>` through `unbackedCropProofs`
    (`programs.ts:1911-1925`);
  - on success it persists `program_doc:<doc>` for the submitted documents and
    `program_docs_closed:<programId>` (`programs.ts:1978-1990`).
- `fsaDocumentClosureReady` (`programs.ts:826-840`) accepts any closure marker whose id
  is `fsa`, `arc_plc`, starts with `arc_plc:`, or ends with `:<crop>`.

## Runtime probe (seed 1, play CLI)

`close_program_documents` with `programId: custom:x:corn`,
`requiredDocuments: ["made_up_doc"]`, `documents: ["made_up_doc"]` returned `OK` with
`marker: program_docs_closed:custom:x:corn`, which `fsaDocumentClosureReady` accepts for
corn. A separate FSA closure with no documents was rejected because the FSA definition
requires `acreage_report`.

## Result

FINDING AP-2: the closure graph and filed set are caller-authored, and the marker
namespace is spoofable. It does not by itself unlock an FSA payment, because
`postFsaArcPlc` independently requires a real filed acreage report
(`programs.ts:1555-1558`) before it reads the marker.
