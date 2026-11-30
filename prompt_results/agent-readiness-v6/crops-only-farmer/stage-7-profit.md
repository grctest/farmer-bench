# Profit — crops-only farmer

**Verdict: Not verifiable — no crops-only fixed-seed reconciliation (CRO-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Reference | `scripted-year-baseline.json` | mixed driver unprofitable seeds 1–3 | committed-artifact |
| Technical loop | work-order/harvest/marketing live | source-verified | source-verified |
| Persona margin | no published band/driver | CRO-01 | source-verified |
| Invariants / NAV | `assertStateInvariants`, `scoreFarmRun` | live generic paths | source-verified |
| Runtime probe | none | not re-probed | runtime-probed: none |

## Trace

Technical support for a crops-only year is strong; a fixed-seed persona margin is absent and the dated reference is not persona evidence.

## How to fix

Add a seed-1 crops-only driver with positive NAV assertion and terminal-state check.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CRO-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`. Historical stage analysis above is retained; no runtime probe was run.
