# Stage 2 - Document closure

Program path: `close_program_documents` -> `fsaDocumentClosureReady` ->
`postFsaArcPlc` / `fsaPaymentReadout`; also `claimDocumentsFiledForCrop` for
insurance claims.

Design intent: [[lat.md/information-programs.md#Programs]] - "The FSA document
closure route requires a persisted current-year acreage report; caller-supplied
document names alone cannot attest one", and crop proof-of-loss documents
require a recorded field event plus a filed acreage report.

## Source verification

- `programDocumentClosure`
  ([[src/farmbench/engine/programs.ts#programDocumentClosure]], programs.ts:761-776)
  is a pure transitive closure over required ids and a references map;
  `programDocumentClosureStatus` (programs.ts:834-851) reports `complete`,
  `required`, `missing`, `closed`.
- `close_program_documents`
  ([[src/farmbench/tools/registry/programs.ts#programsToolEntries]], registry/programs.ts:1815-1987):
  - a known `programId` (`DISASTER_PROGRAMS`, `COST_SHARE_DEFINITIONS`,
    `FSA_PROGRAM_DEFINITION`) replaces caller `requiredDocuments`
    (registry/programs.ts:1827-1842); `fsa` itself is not in any definition
    table, so for `programId: 'fsa'` the caller list is used;
  - `acreage_report` in the submitted set is dropped unless a current-year
    report is persisted (registry/programs.ts:1879-1886);
  - `unbackedCropProofs` rejects crop proof documents without a current-year
    field event or a filed acreage report (registry/programs.ts:1887-1901,
    helper at registry/programs.ts:472-495);
  - for `fsa`, `arc_plc`, `arc_plc:*` markers, the handler additionally requires
    `acreage_report` in the closure and a current-year report
    (registry/programs.ts:1931-1953);
  - only then writes `program_doc:<doc>` entries and
    `program_docs_closed:<programId>` (registry/programs.ts:1954-1966).
- `fsaDocumentClosureReady`
  ([[src/farmbench/engine/programs.ts#fsaDocumentClosureReady]], programs.ts:799-813)
  accepts a marker when the suffix equals `fsa`, equals `arc_plc`, starts with
  `arc_plc:`, **or ends with `:<crop>`**.

## Gap (Medium): crop-suffixed custom markers satisfy the FSA gate

The marker namespace is caller-chosen and the consumer matches any marker that
ends in `:<crop>`. With `programId: 'anything:corn'`, `requiredDocuments: ['x']`
and `documents: ['x']`, `closesFsaMarker` is false (registry/programs.ts:1931-1934),
so the acreage-report requirement at :1935-1953 is skipped, and
`program_docs_closed:anything:corn` is written. `fsaDocumentClosureReady(apps,
'corn')` then returns true at programs.ts:810, so the day-215 FSA payment gate
(programs.ts:1588-1604) and the readout (fsa.ts:99) treat documents as complete
without any acreage report in the closure.

## Gap (Medium): legacy reversed proof form bypasses the event guard

`unbackedCropProofs` matches only `/proof_of_loss[:_/]?([a-z][a-z0-9_]*)/`
(registry/programs.ts:477). The consumer
[[src/farmbench/engine/insurance-engine.ts#proofOfLossCrop]] (insurance-engine.ts:1059-1069)
deliberately also accepts the legacy `<crop>[:/]proof_of_loss` form. A caller
can therefore submit `documents: ['corn/proof_of_loss']`: the guard does not
recognise it, the string is persisted as `program_doc:corn/proof_of_loss`, and
`claimDocumentsFiledForCrop` (insurance-engine.ts:1076-1092) reports complete
with no recorded field event. That boolean feeds `report_crop_loss`
(registry/insurance.ts:605-621), `appeal_insurance_denial`
(registry/insurance.ts:1021-1025) and year-end settlement
(finance/insurance-night.ts:310-315).

## Verdict

Gap. Both holes are source-verified; neither requires a runtime probe. See
`findings-and-fixes.md` F-36-1 and F-36-2 for the exact fixes.
