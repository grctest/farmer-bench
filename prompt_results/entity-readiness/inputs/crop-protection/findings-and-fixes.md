# Findings and fixes — `crop protection SKUs`

Severity: **Critical** core-loop/money-mint/harness crash; **High** advertised capability dead or materially misleading; **Medium** partial mechanic/hidden state/agent friction; **Low** localized drift. Every finding has an exact fix and a positive/negative regression pair.

## F-01 — Prompt cites a nonexistent symbol `applySpray` (Low)

Live symbols are `crop-operations.ts#applySprayWorkOrder` (:970) and `resistanceFactorAfterSpray` in `application-constraints.ts:1527`; effects are consumed via completed work orders.
- **Fix.** Update the prompt/docs to name `applySprayWorkOrder` and the correct module.
- **Positive regression.** Documentation symbol lookup resolves to an exported symbol.
- **Negative regression.** No audit cites a stale helper as the handler.

## F-02 — Strict-label mode is opt-in (Medium)

`strict`/`strictLabelMode` hard-blocks pollinator/max-rate/uncertified-RUP/high-wind reasons only when passed (field-work.ts:186); `standard` prices pollinator/bee-hazard exposure and efficacy cut while still booking.
- **Fix.** Publish which label reasons are price-only vs hard-blocked in `get_field_status`.
- **Positive regression.** Agent sees the exact violation set before booking.
- **Negative regression.** No silent pricing of a compliance-critical violation.

## F-03 — Economics not attributable (Low)

No source-only method isolates spray SKU profit for seed 1001; the published reference is whole-farm and unprofitable on all three seeds.
- **Fix.** Add a counterfactual probe artifact with a fixed seed and explicit SKU attribution.
- **Positive regression.** Probe reports spray-attributable margin.
- **Negative regression.** No generic reference profitability is presented as entity profitability.

## Resolved / now-fixed (verified this re-run)

**Confirmed fixed:** per-mode spray resistance is single-sourced in agronomy and consumed by both the threshold block and scouting advice; spray residues survive settlement (post-v2 remediation, current source).

## Non-findings (source-verified PASS)

Where the stage bodies show no open finding, the applicable gates pass in current source: single registry entry, closed schemas, phase gating, at-most-once ledger posting, non-destructive rejections, live settlement/Night paths, observation and invariant coverage. No money-mint or harness-crash path was found in the audited seam.
