# Findings and fixes

Ranked by severity. Every finding is **source-verified**; none is runtime-probed.

## F-36-1 (High) — `close_program_documents` lets the caller define the closure set

- Severity: High
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/programs.ts#programsToolEntries`
  (`close_program_documents`, `:1291-1434`); consumer
  `src/farmbench/engine/programs.ts#fsaDocumentClosureReady` (`:802-816`).
- Why: `requiredDocuments` is taken from caller input when non-empty
  (`:1304-1309`). The current-year acreage-report filter and the
  `unbackedCropProofs` check only run for documents actually in that set
  (`:1346-1381`, `:1357-1360`). Passing `programId: 'fsa'`,
  `requiredDocuments: ['x']`, `documents: ['x']` writes the marker
  `program_docs_closed:fsa`, which `fsaDocumentClosureReady` accepts. A caller
  thus self-attests FSA document closure with no filed acreage and no event.
- Exact fix: ignore caller `requiredDocuments`/`references` when a known
  `programId` resolves to a definition (use the definition's closure), and
  refuse to write an `fsa`/`arc_plc` marker unless `requiredClosure` includes
  `acreage_report` and a current-year acreage report exists. Keep the
  explicit-documents path only under a `custom:` programId.
- Positive regression: `programId: 'fsa'` with arbitrary docs returns
  `MISSING_DOCUMENT` until a real acreage report and required documents exist.
- Negative regression: a genuinely complete FSA document set still writes the
  marker and unblocks payment.

## F-36-2 (High) — Disaster `apply_grant` accepts caller acreage and documents

- Severity: High
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/programs.ts#programsToolEntries`
  (`apply_grant`, `:316-505`); `src/farmbench/engine/programs.ts#evaluateExtendedProgram`
  (`:533-628`).
- Why: when `eventId` is empty or no aid filing exists, `acres` falls back to
  the caller value and `filedDocuments` falls back to caller `filedDocuments`
  (`registry/programs.ts:345`, `:352`). `evaluateExtendedProgram` only checks
  that the strings include the required documents and that an acreage report
  and insurance policy exist (`engine/programs.ts:540-542`, `:607-615`); it
  does not require a recorded event. The tool then posts a `receivables`
  ledger entry and schedules a `grant_payment` (`registry/programs.ts:456-491`).
- Exact fix: for `definition.kind === 'disaster'`, require a non-empty
  `eventId` with a matching persisted `aidFilingFor` record, and take `acres`
  and `filedDocuments` from that filing only; reject a caller-supplied
  `filedDocuments` with `CALLER_DOCUMENT_REJECTED`.
- Positive regression: a disaster grant with no event/filing returns
  `NO_LOSS_RECORD` (or `DISASTER_PREREQUISITE_MISSING`) and posts nothing.
- Negative regression: a real event-linked claim with a filed acreage report
  and insurance still pays within the pool.

## F-36-3 (Low) — Boundary validation does not recognize document attestations

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`
  (`:66-84`).
- Why: `documents`, `filedDocuments`, `requiredDocuments` and `references` are
  not in the attestation key set, so permissive tools accept and act on them
  without echoing them as `ignoredArgs`.
- Exact fix: add the document-attestation keys (or rely on F-36-1/2 fixes to
  ignore them) so a caller string is either rejected or echoed as ignored.
- Positive regression: passing `filedDocuments` returns `ignoredArgs: ['filedDocuments']`.
- Negative regression: legitimate document filing via the dedicated tool is
  unaffected.

## Counts

Critical 0, High 2, Medium 0, Low 1.
