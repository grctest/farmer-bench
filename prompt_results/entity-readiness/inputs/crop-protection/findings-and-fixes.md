# Findings and fixes — `crop protection SKUs`

Severity: **Critical** core-loop/money-mint/harness crash; **High** advertised capability dead or materially misleading; **Medium** partial mechanic/hidden state/agent friction; **Low** localized drift. Every finding was re-checked against current source on this re-run.

## F-01 — Prompt cites a nonexistent symbol `applySpray` (Low)

Live symbols are `crop-operations.ts#applySprayWorkOrder` (:970, called from crop-completion.ts:1449) and `application-constraints.ts#resistanceFactorAfterSpray` (:1527); booking is `registry/field-work.ts#createSprayWorkOrder` (:270). No `applySpray` symbol exists in `src/`. **Evidence: source-verified.**
- **Fix.** Update the prompt/docs to name `applySprayWorkOrder` and the correct module for the resistance helper.
- **Positive regression.** Documentation symbol lookup resolves to an exported symbol.
- **Negative regression.** No audit cites a stale helper as the handler.

## F-02 — Strict-label mode is opt-in (Medium)

`strict`/`strictLabelMode` hard-blocks pollinator, max-rate, uncertified-RUP, high-wind, rainfast and inversion reasons before any chemical is consumed; `standard` prices pollinator/bee-hazard exposure and cuts efficacy while still booking the pass (registry/field-work.ts:218, handler :186). An agent that never passes `strict` can book a compliance-critical exposure at a price. **Evidence: source-verified.**
- **Fix.** Publish which label reasons are price-only versus hard-blocked in `get_field_status`, and consider defaulting compliance-critical reasons to hard-block.
- **Positive regression.** Agent sees the exact violation set and blocking mode before booking.
- **Negative regression.** No silent pricing of a compliance-critical violation in `standard`.

## F-03 — Economics not attributable (Low)

No source-only method isolates spray-SKU profit for seed 1001; the published reference is whole-farm and was not runtime-probed. **Evidence: source-verified.**
- **Fix.** Add a counterfactual probe artifact with a fixed seed and explicit SKU attribution.
- **Positive regression.** Probe reports spray-attributable margin.
- **Negative regression.** No generic reference profitability is presented as entity profitability.

## Resolved / now-fixed (verified this re-run)

- **Per-mode resistance single-sourced: confirmed.** `resistanceFactorAfterSpray` is consumed by both the threshold block and scouting advice (agronomy.ts:392, pests.ts:841, spatial-health :861); no parallel authority.
- **Spray residues survive settlement: confirmed.**
- **Max-rate is hard-blocked in every mode** via `labelRateExceeded` → `LABEL_RATE_EXCEEDED`.

## Non-findings (source-verified PASS)

Five SKUs catalog-validated, single registry entry, closed schemas, phase gating, at-most-once ledger posting, non-destructive rejections, live work-order settlement, real inventory debit, observation and invariant coverage; no money-mint or harness-crash path in the audited seam.
