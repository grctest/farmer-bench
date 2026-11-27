# Agent readiness v6 — the acreage-report and spot-check farmer (prompt 91)

## Overall verdict

Partially functional.

### Technical support

Acreage filing, the 5% tolerance spot check, document closure and stacking conflicts are live: `postFsaArcPlc` withholds on late/withheld/spot-check/document gates, and the close marker is read at settlement. But two deadline authorities are published (day 30 vs days 259–345), and no program-specific invariant covers the applications/receipts seams. No runtime probe was run.

### Economic viability

Not established. No accurate-versus-sloppy filing A/B season is published; the committed reference is unprofitable on seeds 1–3 and applies 5.7% sequestration to FSA payments.

## Scope

Prompt 91 stages 1–7; reporting accuracy, spot checks, document closure and stacking. Yield maximisation, programme selection, disaster claims and marketing are out of scope except where a reporting decision changes them.

## Method and evidence labels

Source-first audit of the current tree. Prior `agent-readiness*/`, `code-quality*/` and sales/environmental audits were treated as leads only. Labels: **source-verified** (traced in current source), **committed-artifact** (dated repository artifact), **historical** (prior report). Nothing is labelled **runtime-probed**; no test, check chain, script, probe or provider was run.

## Severity counts

| Severity | Open | Partially closed | Closed in source |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 1 | 0 | 0 |
| Medium | 2 | 0 | 0 |
| Low | 1 | 0 | 0 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | A-01: contradictory deadline authorities on two reads. |
| 2 acreage reports | [stage-2-acreage-reports.md](stage-2-acreage-reports.md) | Partially functional | A-03: no preview verdict on the filing tool. |
| 3 spot checks | [stage-3-spot-checks.md](stage-3-spot-checks.md) | Partially functional | See stage doc |
| 4 document closure | [stage-4-document-closure.md](stage-4-document-closure.md) | Partially functional | See stage doc |
| 5 stacking | [stage-5-stacking.md](stage-5-stacking.md) | Partially functional | See stage doc |
| 6 receivables | [stage-6-receivables.md](stage-6-receivables.md) | Partially functional | A-04: haircut provenance is not surfaced on the payment tool. |
| 7 profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | A-02: missing program invariant; no persona A/B. |

## Top open issues

- A-01 (High): Two FSA deadline authorities are published and both are accepted by the handler
- A-02 (Medium): Program applications, filings and receivables are not covered by the invariant hub
- A-03 (Medium): Acreage filed acres are caller-supplied at filing and only checked against state at payment
- A-04 (Low): Receivable haircut is live but its provenance is not surfaced in the payment readout

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

