# Stage 2 - Scoring

Trace body-condition derivation and bounded history per species/detail level; verify the trend starts from real scores and updates on Night.

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Weight-based species | `src/farmbench/engine/livestock-depth.ts#bodyConditionScore(kgLive, kgTarget)` maps the weight ratio to a 1-5 score (`livestock-depth.ts:18-26`). |
| Health-based species | `src/farmbench/engine/livestock-reserves.ts#conditionScoreFromHealth` maps 0-100 health to 1-5 (`livestock-reserves.ts:126-131`) when no growth ratio exists for the species. |
| Per-tick derivation | `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` (`:234-360`) computes `baseCondition` from weight or health, a health/thermal `conditionOffset` damped 25% toward its target, and clamps `conditionScore` to 1-5. |
| Persistence | `src/farmbench/engine/livestock-tick.ts:1700-1730` writes `conditionScore` and `conditionScoreHistory` back to the herd through `nextBcsHistory`. |
| Bounded history | `src/farmbench/engine/livestock-depth.ts#nextBcsHistory` appends only at Night, only for tracked herds, rounds to 0.1 and keeps the last 14 entries (`livestock-depth.ts:139-155`). |
| Trend | `bcsTrend` is a least-squares slope over the oldest-first history with a +/-0.05 steady band (`:29-80`). |
| Detail levels | The same herd score exists in `standard`; `realism_v1` cohort/individual detail adds per-animal needs through `src/farmbench/engine/livestock-cohorts.ts`, but condition history is herd-level. |
| Effective downstream | `conditionScore` feeds `dailyMortality` (`livestock-reserves.ts:196-270`), `conditionDrift` (`:138-190`), cull value (`src/farmbench/engine/livestock-breeding.ts:90-110`, `:148-167`) and the reserves alert when the trend is falling (`livestock-reserves.ts:813-822`). |

## Trace

- Night tick: reserves -> sufficiency -> condition score -> mortality -> persist -> append history.
- `track_condition start` seeds the buffer; with fewer than two entries the trend reports `steady` with a "too few scores" note (`livestock-depth.ts:47-57`).

## Notes

- For species without a growth ratio the base condition already comes from health and the offset subtracts health again (L-66-2, Low, double-count).
