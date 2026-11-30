# Outcome — large-crew multi-foreman farmer

**Verdict: Not verifiable — no crew fixed-seed reconciliation (CRE-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Reference | `scripted-year-baseline.json` | mixed driver unprofitable seeds 1–3 | committed-artifact |
| Technical loop | org/delegation/payroll live | source-verified | source-verified |
| Persona margin | no crew ROI band/driver | CRE-01 | source-verified |
| Invariants / NAV | `assertStateInvariants`, `scoreFarmRun`, `assertStandingDutiesState` | live generic paths | source-verified |
| Runtime probe | none | not re-probed | runtime-probed: none |

## Trace

Extra hands create real schedulable capacity and delegated work settles; no fixed-seed crew margin exists and the dated reference is not persona evidence.

## How to fix

Add a seed-1 two-foreman/eight-hand driver with positive NAV assertion.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CRE-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`. Historical stage analysis above is retained; no runtime probe was run.
