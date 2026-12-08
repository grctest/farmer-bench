# Verification - accountant

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS.accountant` (20,000c, 5 days, 0.88, 0.02, no conflict); shared caps, brief rules, staleness and second opinion.
- `src/farmbench/engine/tax.ts` and `src/farmbench/tools/registry/finance-tax.ts` were read in earlier passes (`validateTaxElection`, `stateDerivedTaxPosition`, filing window, prepayment, period close, statements).

## Not verified

- That accountant advice is specific to tax elections rather than generic prose.
- Any economic outcome (no probe).

## Enhancement pass

Re-read in this pass (read/grep only; no bash, no tests, no lat CLI):

- `src/farmbench/engine/consultation.ts` (whole file): `SPECIALISTS` 35-84 (accountant 60-67), caps 94-107, `MIN_PROJECTION_QUALITY` 139, topics 158-167, `requestConsultation` 306-515 (fee 408-468, id 437), `advanceConsultationNight` 527-722 (accountant branch 578-627, application keys 653-682), `cancelConsultation` 1412-1529, `verifiedProjectionDocumentKeys` 1574-1592, `resolveProjectionArtifact` 1595-1616.
- `src/farmbench/engine/finance-system.ts:150-206`: Night caller `advanceConsultationNight` at 196; `taxAuditNight` runs before it (177-184).
- `src/farmbench/engine/finance/lending-night.ts:140-141`: `postUnderpaymentPenalty` and `postYearEndTaxExtension` are Night callers.
- `src/farmbench/engine/tax.ts`: prefixes 37/691, `applyTaxElection` 243-315 (ALREADY_ELECTED 274-282), `stateDerivedTaxPosition` 317-336, filing window 614-618, `postYearEndTaxExtension` 628-665, `postUnderpaymentPenalty` 737-815.
- `src/farmbench/tools/registry/finance-tax.ts:80-430`: `pay_estimated_tax`, `set_tax_election`, `file_tax_return` (window/ALREADY_FILED 206-230, posting and marker 326-375), `close_period`.
- `src/farmbench/engine/lender.ts:63-127, 560-629`: package documents, `lenderPackageStatus`, `lenderReviewWindowOpen` (day 1-30 or >= 275), `lenderFiledDocuments`.
- `src/farmbench/tools/registry/finance-credit.ts:567-699`: `file_lender_package` requires a resolved projection artifact (`resolveProjectionArtifact`) and writes year-stamped markers.
- `src/farmbench/engine/state/invariants-extra.ts:1322-1405`: `assertConsultationState`; unique-id check 1328-1331; `taxDeliverables` are not validated (only `deliverable` at 1373-1382).
- `src/farmbench/tools/registry/consultation.ts:35-300`: single `manage_consultation` entry; status exposes `deliverable` and `taxDeliverables`.
- `src/farmbench/engine/info-state.ts:307-316`: `addInfoDays` (5-day lag lands on day+5).
- `tests/unit/entity-readiness/contractors-accountant.test.ts`: existing acceptance tests cover F-01..F-08 (projection artifact, status disclosure, lender package, quality grading, request-key dedupe/refund, per-year cap, short brief). No test covers `taxDeliverables` or id reuse after cancellation.

Queries used: `grep taxDeliverables|tax_return_filing|deliverable.documentKey` over `src/farmbench`; `grep postUnderpaymentPenalty|postYearEndTaxExtension`; `grep advanceConsultationNight|addInfoDays`; `grep LENDER_FILED_DOC_PREFIX|lenderPackageStatus|lenderReviewWindowOpen|verifiedProjectionDocumentKeys|resolveProjectionArtifact`; `grep accountant|taxDeliverables|tax_return_filing` over `tests/`; `grep accountant|tax election` over `lat.md` (finance.md, information-programs.md, compliance-trade.md).

Evidence classes: all new material claims are **source-verified** (file:line above). Nothing was runtime-probed: no dispatcher probe was authorised, so the fixed setup (seed 42, current ruleset, "standard diversified farm", 365 days) was not exercised; NEW-01's economic effect and NEW-02's crash path are derived from source only.

Dispositions: 6 confirmed / 1 corrected / 0 invalidated / 2 new (NEW-01 High, NEW-02 Critical). See [README.md](README.md#new-findings-enhancement-pass).
