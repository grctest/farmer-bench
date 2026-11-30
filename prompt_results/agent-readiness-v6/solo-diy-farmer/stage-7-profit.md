# Profit — solo DIY farmer

**Verdict: Not verifiable — no no-hire fixed-seed reconciliation (SOLO-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Reference | `runner/scripted.ts#runScriptedFarmYears`, `scripted-year-baseline.json` | mixed artifact unprofitable seeds 1–3 | committed-artifact |
| Technical loop | owner capacity/clock/sale live | source-verified | source-verified |
| Persona margin | no published band/driver | SOLO-01 | source-verified |
| Invariants / NAV | `assertStateInvariants`, `scoreFarmRun` | live generic paths | source-verified |
| Runtime probe | none | not re-probed | runtime-probed: none |

## Trace

Technical support for a no-hire year is strong; the shipped scripted year is only a dated artifact and no fixed-seed no-hire margin exists.

## How to fix

Add a seed-1 no-hire driver with positive NAV assertion and terminal-state check.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — SOLO-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`. Historical stage analysis above is retained; no runtime probe was run.
