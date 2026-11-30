# Profit, invariants and repeatability — flower cutting crew

**Verdict: Not verifiable — no fixed-seed flower-crew run; per-cut hours and owner labour cost are wrong (F-01/F-03).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Reference baseline | `docs/reference/scripted-year-baseline.json` | mixed crop-layer, unprofitable seeds 1–3 | committed-artifact |
| Cut hours | none (F-01) | cannot reconcile four graded cuts | source-verified |
| Owner labour | zero hours at Night (F-03) | understates cost | source-verified |
| Invariants / NAV | `assertStateInvariants`, `scoreFarmRun` | live generic paths | source-verified |
| Second season | worker state/fatigue persistence generic | cut-specific persistence unproven | source-verified |
| Runtime probe | none | not re-probed | runtime-probed: none |

## Trace

A fixed-seed 365-day crew margin cannot be reconciled because per-cut hours are absent and owner labour is free; the dated reference is not crew evidence. Technical support and economic viability are separate and both unproven for this entity.

## How to fix

After F-01/F-03 land, add a seed-1 flower-crew driver with positive NAV assertion and four booked cuts; repeat a second season.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `F-01`, `F-03`. No runtime provider or full suite was run.
