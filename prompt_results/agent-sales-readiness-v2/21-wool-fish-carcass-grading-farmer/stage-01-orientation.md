# Stage 1 - Orientation

Does `buildObservation` expose wool, fish and carcass lots with grade and dressing yield before sale?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Fish grade readout | `grade: fishGrade(pond.healthPct)` | `src/farmbench/engine/observe.ts:3365` | source-verified |
| Fish refusal alerts | pond grade + idempotent refusal ids | `src/farmbench/engine/observe-alerts.ts:1787`, `:2216` | source-verified |
| Welfare view | score, band, `premiumMultiplier`, `eligible` | `src/farmbench/engine/observe-alerts.ts:3100-3104` | source-verified |
| Wool-specific grade view | none found | `src/farmbench/engine/observe.ts` (grep `wool`) | source-verified (absence) |
| Dressing-yield field | none found | `src/farmbench/engine/observe.ts` (grep `dressing`) | source-verified (absence) |

## Trace

Fish orientation is real: the pond status carries a state-derived `fishGrade`, and the
alert builder repeats it with refusal ids. Welfare orientation is real for herds. Wool and
carcass lots are only visible through the generic inventory list; there is no dedicated
wool grade or expected-dressing readout before a sale.

## Verdict

Partially functional. Fish and welfare orientation pass; wool/carcass grade and dressing yield
are not observable before sale (see F21-4).
