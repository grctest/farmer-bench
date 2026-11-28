# Agent readiness v6 — the acreage-report and spot-check farmer (prompt 91)

## Overall verdict

Partially functional.

### Technical support

Source-verified: acreage filing, ARC/PLC election, spot-check tolerance math, document closure, stacking conflicts, FSA payment and receivable valuation are live. Gaps: two contradictory deadline authorities are both accepted by the handler, no programs-state invariant validator exists, filed acres are caller-supplied until payment-day check, and haircut provenance is not surfaced in the payment readout. No runtime probe was run.

### Economic viability

Not established for this persona. The committed reference (`docs/reference/scripted-year-baseline.json`, README) reports seeds 1–3 unprofitable; no accurate-versus-sloppy-reporting persona A/B exists.

## Scope

Prompt 91 stages 1–7; scope limited to acreage reporting and the payment gate. Yield maximisation, programme selection, disaster claims and marketing are out of scope except where a reporting decision changes them.

## Method and evidence labels

Source-first audit of the current tree. Prior agent-readiness, code-quality, sales and environmental audits were treated as leads only. Labels: **source-verified**, **committed-artifact**, **historical**. Nothing is labelled **runtime-probed**.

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
| 1 orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | A-01: deadline authority is contradictory. |
| 2 acreage reports | [stage-2-acreage-reports.md](stage-2-acreage-reports.md) | Partially functional | A-03: filed acres caller-supplied until payment. |
| 3 spot checks | [stage-3-spot-checks.md](stage-3-spot-checks.md) | Partially functional | A-03: no preview verdict at filing. |
| 4 document closure | [stage-4-document-closure.md](stage-4-document-closure.md) | Partially functional | Closure live; no new finding. |
| 5 stacking | [stage-5-stacking.md](stage-5-stacking.md) | Partially functional | Stacking gate live; no new finding. |
| 6 receivables | [stage-6-receivables.md](stage-6-receivables.md) | Partially functional | A-04: haircut provenance not surfaced. |
| 7 profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No persona-pure fixed-seed A/B. |

## Top open issues

- A-01 (High): two FSA deadline authorities are published and both are accepted by the handler
- A-02 (Medium): program applications, filings and receivables are not covered by the invariant hub
- A-03 (Medium): filed acres are caller-supplied at filing and only checked against state at payment
- A-04 (Low): receivable haircut provenance is not surfaced in the payment readout

## Now-fixed / resolved items

None of the four v6 findings for this persona were resolved by the recent source commits; all remain open against current source.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
