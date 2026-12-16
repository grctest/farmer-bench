# Path 2 - Document closure

Claim under test: `programDocumentClosure` must require a recorded field event,
not free text (`lat.md/compliance-trade.md#Documents and label constraints`).

## Source evidence (source-verified)

- `programDocumentClosure(requiredDocuments, references)` (`programs.ts:762`)
  walks the reference graph from caller inputs and returns the transitive
  closure; `programDocumentClosureStatus` (`:835`) reports
  `complete`/`required`/`missing`/`closed`.
- `close_program_documents` (`src/farmbench/tools/registry/programs.ts:1818`)
  resolves `requiredDocuments` from a known program definition, but
  **`references` and `documents` come from the caller**. `submittedDocuments`
  are the caller strings, with `acreage_report` kept only when a current-year
  real report exists. They are folded into `filedDocuments` and persisted as
  `program_doc:<name>` markers.
- `unbackedCropProofs` (`programs.ts:470`) parses `proof_of_loss_<crop>` out of
  the document names and refuses with `NO_LOSS_RECORD` unless (a) some event
  this year has `affectedSystems` including `fields` and (b) the crop has a
  filed acreage report. So a proof-of-loss cannot be pure free text.
- FSA/ARC closure has an extra guard: a current-year acreage report is
  mandatory (`MISSING_DOCUMENT` with `reason`).

## Observed state changes

On success: `program_docs_closed:<programId>` plus `program_doc:<name>`
markers; on failure none.

## Rejection codes

`VALIDATION_ERROR` (no program id or required list), `NO_LOSS_RECORD`,
`MISSING_DOCUMENT`.

## Score effect

Closure unlocks downstream payments (e.g. the FSA Night payment), so a wrongly
closed set could unlock cash - see finding F1.

## Verdict

PARTIAL. The field-event and acreage requirements are real, but non-acreage
documents and the reference graph are caller-attested.
