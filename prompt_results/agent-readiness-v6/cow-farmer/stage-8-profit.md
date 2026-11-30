# Profit — cow farmer

**Verdict: Not verifiable — no cattle-only fixed-seed reconciliation (COW-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Reference | `scripted-year-baseline.json` | mixed driver unprofitable seeds 1–3 | committed-artifact |
| Technical loop | breeding/milk/manure/sale live | source-verified | source-verified |
| Persona margin | no published band/driver | COW-01 | source-verified |
| Invariants / NAV | `assertStateInvariants`, `scoreFarmRun` | live generic paths | source-verified |
| Runtime probe | none | not re-probed | runtime-probed: none |

## Trace

Technical support for a 305-day lactation or calf-to-finish cycle is strong, but no fixed-seed cattle-only margin exists and the dated reference is not persona evidence.

## How to fix

Add seed-1 dairy-only and beef-only drivers with positive NAV assertions.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — COW-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`. Historical stage analysis above is retained; no runtime probe was run.
