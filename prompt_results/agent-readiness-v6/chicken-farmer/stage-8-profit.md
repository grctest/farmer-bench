# Profit — chicken farmer

**Verdict: Not verifiable — no layer/broiler-only fixed-seed reconciliation (CHK-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Reference | `scripted-year-baseline.json` | mixed driver unprofitable seeds 1–3 | committed-artifact |
| Technical loop | full poultry loop live | source-verified | source-verified |
| Persona margin | no published band/driver | CHK-01 | source-verified |
| Invariants / NAV | `assertStateInvariants`, `scoreFarmRun` | live generic paths | source-verified |
| Runtime probe | none | not re-probed | runtime-probed: none |

## Trace

The technical support for a layer/broiler cycle is strong, but a fixed-seed persona margin is absent and the dated reference is not persona evidence. The two results are reported separately.

## How to fix

Add seed-1 layer-only and broiler-only drivers with positive NAV assertions.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CHK-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/poultry.ts#poultryNextActions`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
