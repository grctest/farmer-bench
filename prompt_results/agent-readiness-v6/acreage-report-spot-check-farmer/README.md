# Agent readiness v6 — acreage-report and spot-check farmer (prompt 91)

## Overall verdict

Partially functional.

### Technical support

The FSA reporting spine is live: `file_acreage_report`/`apply_grant` persist keyed reports with deadline checks, `fsaPaymentReadout` shares settlement acreage evidence with `fsaPlantedAcresForCrop`, spot checks apply a 5% tolerance on the payment day, ARC/PLC payments use calibrated netting, and `close_program_documents` is exposed. Residuals: the ARC benchmark handler does not pass a state-derived reference yield, a pending-program notice fires every night for any non-empty application set, the FSA payment deadline names a read-only tool, the document-closure marker is not read by any payment-release path, and CRP is excluded from the stacking conflict comparison. No runtime probe was run.

### Economic viability

Not established for this persona. The committed reference is profitable on seeds 2–3 and negative on seed 1; no accurate-versus-sloppy filing A/B was executed.

## Scope

Prompt 91 stages 1–7: orientation, acreage reports, spot checks, document closure, stacking, receivables, profit. Out of scope: yield maximisation, programme selection, disaster claims and marketing except where a reporting decision changes them.

## Method and evidence labels

Read the full prompt, current non-test `lat.md/`, root `README.md`/`CHANGELOG.md`, then current `src/`. Prior v2/v3/v4 reports used only as leads after source tracing. Labels: **source-verified**, **committed-artifact**, **historical**; nothing **runtime-probed**. A1–A16 remediation treated as pending unless visible.

## Severity counts

| Severity | Open | Closed in source |
|---|---|---|
| High | 1 | 0 |
| Medium | 4 | 5 |
| Low | 1 | 0 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | Payment deadline names read-only tool |
| 2 Acreage reports | [stage-2-acreage-reports.md](stage-2-acreage-reports.md) | Partially functional | Caller-year/acre aliases |
| 3 Spot checks | [stage-3-spot-checks.md](stage-3-spot-checks.md) | Partially functional | Preview/settlement share evidence |
| 4 Document closure | [stage-4-document-closure.md](stage-4-document-closure.md) | Partially functional | Closure not required for payment |
| 5 Stacking | [stage-5-stacking.md](stage-5-stacking.md) | Partially functional | CRP excluded from conflict set |
| 6 Receivables | [stage-6-receivables.md](stage-6-receivables.md) | Partially functional | Haircut on pending balance |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No filing A/B; seed 1 negative |

## Top open issues

- AR-01 (Medium): `recordArcBenchmark` handler omits the state-derived `referenceYieldBuPerAcre`, so the engine cross-check is never applied.
- AR-02 (Medium): `PROGRAM_APPLICATION_PENDING` notice fires nightly for any non-empty application set.
- AR-03 (Medium): `get_upcoming_obligations` names read-only `get_fsa_payment` as the enabling tool for the payment deadline.
- AR-04 (Medium): no settlement path requires the document-closure marker before releasing payment.
- AR-05 (High): no accurate-versus-sloppy filing counterfactual; seed 1 negative.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
