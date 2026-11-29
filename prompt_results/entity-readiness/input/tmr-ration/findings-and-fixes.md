# Findings and fixes — `tmr-ration`

Severity: **Critical** core-loop/money-mint/harness crash; **High** advertised capability dead or materially misleading; **Medium** partial mechanic/hidden state/agent friction; **Low** localized drift. Every finding was re-checked against current source on this re-run.

## F-01 — Incomplete ration is priced, not refused (Medium)

`evaluateRation` returns `missing` and an `outputMultiplier` of 0.75 (substitute-only) or 0.5, and the feeding tool books the pass with `missingComponents` disclosed (registry-livestock.ts:501,775-777). The prompt's "refuses a ration missing a published component" is not implemented as a hard rejection. **Evidence: source-verified.**
- **Fix.** Add a `RATION_INCOMPLETE` reject branch in the feeding handler when `completeness.complete === false`, with an explicit opt-in override that still books the haircut.
- **Positive regression.** Complete TMR books at full output; missing-line mix with no override is refused with specific `missingComponents`.
- **Negative regression.** A refused feed consumes no lot and posts no value transfer.

## F-02 — Label-only TMR lot is complete (Medium)

For a `tmr-ration` lot with no persisted `components`, `persistedMix` is undefined, `rationComponents` falls back to `['tmr-ration']`, and `evaluateRation` returns complete at the branch `effective.has('tmr-ration')` (livestock-ration.ts:246-253; registry-livestock.ts:469-475). The component gate can be bypassed by the label alone. **Evidence: source-verified.**
- **Fix.** Require a persisted component list for any TMR lot (purchased or mixed) or treat a label-only TMR as a substitute with a 0.75 multiplier until components are recorded.
- **Positive regression.** A four-component TMR is complete; a label-only lot is visibly incomplete.
- **Negative regression.** No lot can claim full TMR output without persisted component evidence.

## F-03 — Milk-component leg is advisory-only (Low)

`deriveMilkComponents` (dairy-operations.ts:577-605) reads only `daysInMilk`, `scc` and `mastitisCases`; ration completeness reaches milk *volume* via `livestock-tick-helpers.ts:534-539` but not fat/protein. The prompt's "milk components through the live species ration path" is not implemented. **Evidence: source-verified.**
- **Fix.** Thread ration completeness into `deriveMilkComponents`, or document that ration affects volume only.
- **Positive regression.** A complete TMR measurably improves fat/protein versus an incomplete ration.
- **Negative regression.** No claim of component response where none exists.

## F-04 — Economics not attributable (Low)

No source-only counterfactual isolates `tmr-ration` margin for seed 1001; no fixed-seed dispatcher run was probed. **Evidence: source-verified.**
- **Fix.** Add a fixed-seed counterfactual probe with explicit TMR-attributable gain/milk margin.
- **Positive regression.** Probe reports TMR-attributable margin.
- **Negative regression.** No generic reference profitability presented as entity profitability.

## Resolved / now-fixed (verified this re-run)

- **Live component authority: confirmed.** `evaluateRation` is called from the feeding handler with the persisted wagon-mix component list; no caller-declared nutrition value is consumed.
- **Growth/milk-volume reach: confirmed.** Completeness scales gain and yield multipliers; the 7-day TMR top-dress is live.
- **Switch discipline: confirmed.** 7-day 0.6/day penalty is live and stamp-based; relabelling does not evade it.

## Non-findings (source-verified PASS)

Catalog price authority, one purchase expense, unique feed lot id, at-most-once lot consumption, specific non-destructive rejections, observation of missing components, settlement/NAV and invariant coverage. No money-mint or harness-crash path found in the audited seam.
