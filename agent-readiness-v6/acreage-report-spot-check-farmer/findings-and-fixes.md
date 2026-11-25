# Findings and fixes — acreage-report and spot-check farmer (v6)

Severity-ranked, re-derived against current source only. No runtime probe was run; every finding is **source-verified, runtime not re-probed** (reference figures are **committed-artifact**). Prior v2/v3/v4 IDs were used only as leads; five v4 items are visibly closed and not re-listed.

## Status summary

| ID | Severity | Stage | Status | One-line change |
|---|---|---|---|---|
| AR-05 | High | 7 | not verifiable | No filing counterfactual; seed 1 negative. |
| AR-01 | Medium | 2 | still-open | ARC benchmark reference yield not passed by handler. |
| AR-02 | Medium | 1 | still-open | Perpetual pending-program notice. |
| AR-03 | Medium | 1 | still-open | Payment deadline names read-only tool. |
| AR-04 | Medium | 4 | still-open | Closure marker not required for payment. |
| AR-06 | Low | 5 | still-open | CRP excluded from stacking conflict set. |

## Severity-ranked table

| ID | Sev | Stage | Grounded finding | Current source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | Plan |
|---|---|---|---|---|---|---|---|---|
| AR-05 | High | 7 | No accurate-vs-sloppy filing counterfactual; seed 1 negative; no program-specific invariant. | `docs/reference/scripted-year-baseline.json`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | Publish a fixed-seed filing-accuracy counterfactual through `runLensCounterfactual` and add a program invariant; keep floor calibration external. | Accurate filing has higher NAV than sloppy under fixed seed. | Over-filed acres trigger a spot-check withholding notice. | — |
| AR-01 | Medium | 2 | `recordArcBenchmark` handler omits `referenceYieldBuPerAcre`, so engine cross-check is unused. | `src/farmbench/tools/registry/finance-filings.ts` (`:247-253`), `src/farmbench/engine/programs.ts#recordArcBenchmark` (`:1033`) | Pass an APH/history-derived reference yield from state into `recordArcBenchmark`. | A benchmark outside tolerance is rejected. | A benchmark near APH is accepted with Olympic averaging. | — |
| AR-02 | Medium | 1 | `PROGRAM_APPLICATION_PENDING` fires nightly for any non-empty applications array. | `src/farmbench/engine/finance/compliance-night.ts` (`:152-167`) | Gate the notice on an unresolved application seam rather than array length. | Only an unresolved application produces a notice. | All closed applications produce no pending notice. | — |
| AR-03 | Medium | 1 | FSA payment deadline names read-only `get_fsa_payment` as enabling tool. | `src/farmbench/tools/registry/finance.ts` (`:132`) | Name an action-oriented enabling tool (e.g. `file_acreage_report`/`close_program_documents`) for the filing/report deadlines and keep `get_fsa_payment` as the read. | Agent can act on a deadline hint. | A passed deadline yields a non-destructive rejection. | — |
| AR-04 | Medium | 4 | No settlement path reads the document-closure marker before payment. | `src/farmbench/engine/programs.ts#postFsaArcPlc` (`:1114`), `#programDocumentClosureStatus` (`:582`) | Require `programDocsClosedKey` in `fsaEligibility`/`postFsaArcPlc` before releasing payment. | Payment waits until required documents are closed. | Missing documents withhold with a specific notice. | — |
| AR-06 | Low | 5 | `enroll_crp` filters all `crp:` keys out of the stackable conflict set. | `src/farmbench/tools/registry/leases.ts#enroll_crp` (`:1125-1136`) | Include normalized CRP keys in the conflict comparison or exclude only FSA bookkeeping prefixes. | CRP self/ARC conflict returns `PROGRAM_CONFLICT`. | A unique CRP enrollment succeeds. | — |

## Note on closed v4 findings

Visibly fixed in current source and not open here: readout shares settlement acreage evidence with `plantedSource` (`fsa.ts:58`); FSA bookkeeping keys filtered from stacking (`programs.ts` NON_PROGRAM_PREFIXES); ARC branch uses `arcPaymentCents` plus calibrated netting (`fsa.ts:121-144`); public `close_program_documents` exists (`programs.ts:927`); calibrated prices/netting live and `fsaSignupOpen` published in the readout; `enroll_crp` now calls the stacking gate; and the day-30/report/payment deadline authority is enforced.
