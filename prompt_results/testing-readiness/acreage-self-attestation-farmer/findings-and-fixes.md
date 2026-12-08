# Findings and fixes

Ranked by severity. Every finding is **source-verified**; none is runtime-probed.

## F-36-1 (High -> Medium) — `close_program_documents` lets the caller define the closure set

- Severity: High -> Medium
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
- Correction (enhancement pass): the caller-trust half is confirmed at
  `registry/programs.ts:345`, `:352`, but the cited receivable posting is not
  reachable through the disaster branch. `livestock_indemnity` and
  `bee_disaster` declare `rateCentsPerAcre: 0` (`:82-83`, `:121-122`), so
  `extendedProgramPaymentCents` returns 0 (`engine/programs.ts:631-646`) and
  the handler takes the `RATES_PENDING` branch (`registry/programs.ts:420-444`)
  with no ledger entry and no scheduled item; `feed_disaster`/`grazing_disaster`
  are redirected to `claim_disaster_aid` first (`:299-315`). The same
  caller-authority defect is live in the cost-share branch: `acres` is read from
  the caller (`:533-537`) and, for `csp`, `eligibleCostCents` as well
  (`:566-570`); `evaluateExtendedProgram` prices
  `min(eligibleCostCents * 40%, acres * rate)` (`engine/programs.ts:635-645`)
  against a 3,000,000c pool (`registry/programs.ts:150-162`), then posts a
  receivable and a `grant_payment` (`:642-671`). Severity stays High: one
  `apply_grant` call with caller `acres` can post up to the pool with no filed
  acreage and no practice evidence.
- Improved fix: in addition to the disaster event requirement, derive
  cost-share `acres` from the applicant's held field acreage and
  `eligibleCostCents` from completed practice work orders; reject caller
  `acres`/`eligibleCostCents` with a typed code (as `declaredCostCents`
  already is at `engine/programs.ts:567-572`). Regression: a `csp` call with
  only caller `acres` posts nothing and echoes `ignoredArgs: ['acres']`; a real
  completed CSP practice still pays within the pool.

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
- Re-verified: `runner/tool-validation.ts:66-84` (the attestation key set omits
  `documents`, `filedDocuments`, `requiredDocuments`, `references`);
  `dispatcher.ts:161-186` echoes only `REJECTED_PRICE_ARG_KEYS`.

## New findings (enhancement pass)

## NEW-01 (Medium) - Proof-of-loss document ids bypass the event guard through a pattern mismatch

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/programs.ts#unbackedCropProofs`
  (`:229-252`, pattern at `:234`);
  `src/farmbench/engine/insurance-engine.ts#claimDocumentsFiledForCrop`
  (`:780-796`); `close_program_documents` persistence
  (`registry/programs.ts:1403-1413`).
- Why: the guard recognizes only `proof_of_loss[:/]<crop>`
  (`/proof_of_loss[:/]([a-z][a-z0-9_]*)/`), while the insurance claim and
  settlement consumer accepts any string containing `proof_of_loss` and the
  crop id (`:792-793`). A caller can file `documents: ['proof_of_loss_corn']`
  through `close_program_documents` with `requiredDocuments: ['x']`; the guard
  skips it (no `:`/`/`), the string is persisted as
  `program_doc:proof_of_loss_corn` (`:1410-1413`), and
  `claimDocumentsFiledForCrop` then reports documents complete with no recorded
  field event. `finance/insurance-night.ts:310-315` settles the claim on that
  boolean, and `lat.md/information-programs.md#Programs` states an arbitrary
  document string cannot self-attest a covered loss.
- Exact fix: one shared parser for proof-of-loss document ids (e.g.
  `parseProofOfLossDocument` returning `{ crop }` or null), used by both the
  guard and the consumer; reject non-canonical `proof_of_loss*` strings at
  `close_program_documents`.
- Positive regression: `documents: ['proof_of_loss_corn']` is rejected (or
  treated as unbacked without an event), and a claim filed from it cannot
  settle.
- Negative regression: canonical `proof_of_loss:corn` with a recorded field
  event and a filed acreage report still enables claim readiness and
  settlement.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F-36-1 | Corrected: severity High -> Medium; marker is forgeable but FSA payment re-checks acreage and spot check. |
| F-36-2 | Corrected: caller trust confirmed; disaster receivable claim invalidated (rate 0 -> `RATES_PENDING`); live mint is the cost-share branch. High retained. |
| F-36-3 | Confirmed at `tool-validation.ts:66-84`. |
| NEW-01 | New: proof-of-loss pattern mismatch (Medium). |
| Counts | confirmed 1, corrected 2, invalidated 0, new 1. |
