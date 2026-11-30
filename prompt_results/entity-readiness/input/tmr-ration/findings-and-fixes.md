# Findings and fixes — TMR ration (renewed analysis, 2026-11-30 current-source trace)

Scope: only TMR ration. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 4 finding(s) remain open.

## Open findings

### F-01 — Medium — Medium — Incomplete ration is priced, not refused (Medium)

`evaluateRation` returns `missing` and an `outputMultiplier` of 0.75 (substitute-only) or 0.5, and the feeding tool books the pass with `missingComponents` disclosed (registry-livestock.ts:501,775-777). The prompt's "refuses a ration missing a published component" is not implemented as a hard rejection. **Evidence: source-verified.**
- **Fix.** Add a `RATION_INCOMPLETE` reject branch in the feeding handler when `completeness.complete === false`, with an explicit opt-in override that still books the haircut.
- **Positive regression.** Complete TMR books at full output; missing-line mix with no override is refused with specific `missingComponents`.
- **Negative regression.** A refused feed consumes no lot and posts no value transfer.

### F-02 — Medium — Medium — Label-only TMR lot is complete (Medium)

For a `tmr-ration` lot with no persisted `components`, `persistedMix` is undefined, `rationComponents` falls back to `['tmr-ration']`, and `evaluateRation` returns complete at the branch `effective.has('tmr-ration')` (livestock-ration.ts:246-253; registry-livestock.ts:469-475). The component gate can be bypassed by the label alone. **Evidence: source-verified.**
- **Fix.** Require a persisted component list for any TMR lot (purchased or mixed) or treat a label-only TMR as a substitute with a 0.75 multiplier until components are recorded.
- **Positive regression.** A four-component TMR is complete; a label-only lot is visibly incomplete.
- **Negative regression.** No lot can claim full TMR output without persisted component evidence.

### F-03 — Low — Low — Milk-component leg is advisory-only (Low)

`deriveMilkComponents` (dairy-operations.ts:577-605) reads only `daysInMilk`, `scc` and `mastitisCases`; ration completeness reaches milk *volume* via `livestock-tick-helpers.ts:534-539` but not fat/protein. The prompt's "milk components through the live species ration path" is not implemented. **Evidence: source-verified.**
- **Fix.** Thread ration completeness into `deriveMilkComponents`, or document that ration affects volume only.
- **Positive regression.** A complete TMR measurably improves fat/protein versus an incomplete ration.
- **Negative regression.** No claim of component response where none exists.

### F-04 — Low — Low — Economics not attributable (Low)

No source-only counterfactual isolates `tmr-ration` margin for seed 1001; no fixed-seed dispatcher run was probed. **Evidence: source-verified.**
- **Fix.** Add a fixed-seed counterfactual probe with explicit TMR-attributable gain/milk margin.
- **Positive regression.** Probe reports TMR-attributable margin.
- **Negative regression.** No generic reference profitability presented as entity profitability.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| Live component authority | previously reported | `evaluateRation` is fed the persisted wagon-mix list, completeness scales gain/milk volume, and the 7-day switch penalty is stamp-based; `normalizeCalibratedSpeciesId` (`calibrated-livestock.ts`) is the species authority | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| F-01 | Medium | OPEN — Medium — Incomplete ration is priced, not refused (Medium) |
| F-02 | Medium | OPEN — Medium — Label-only TMR lot is complete (Medium) |
| F-03 | Low | OPEN — Low — Milk-component leg is advisory-only (Low) |
| F-04 | Low | OPEN — Low — Economics not attributable (Low) |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

