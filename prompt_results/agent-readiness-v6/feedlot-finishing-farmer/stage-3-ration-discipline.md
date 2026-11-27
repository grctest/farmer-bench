# Stage 3 — Ration discipline

Verdict: **Partially functional** (completeness bites; switch and phase labels do not fully bite).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `manage_livestock action=feed` writes `feedLot.components`, `phase`, `lastRationChange*`, `bunkCmPerHead` (`registry-livestock.ts:696-715`) (source-verified) |
| Reachable | Pass | Ration is built from catalog product ids (`livestock-ration.ts#SPECIES_RATIONS`) (source-verified) |
| Executed | Pass | `herdDiscipline` (`livestock-husbandry.ts:156`) has a live Night caller at `livestock-tick.ts:722` (source-verified) |
| Effective | Partial | Completeness multiplies `gainMultiplier` (`livestock-husbandry.ts:302`); switch penalty only adds `healthPenaltyPerDay` (`:373-378`) and phase uses caller-supplied `feedLot.phase` (`:356`) (source-verified) |
| Observable/recoverable | Pass | `HUSBANDRY_DISCIPLINE` notices with specific messages are published each Night (source-verified) |
| Settled/durable | Pass | `healthPenalty` feeds mortality/health; `gainMultiplier` feeds weight (source-verified) |
| Repeatable/economical | Partial | A switch penalty does not directly reduce sale weight; a convenient phase label avoids the cattle phase discount |

## Trace

`evaluateRation('feedlot', components)` requires `cattle-grain` + `hay` (substitute `silage`) and returns `outputMultiplier` (0.5 on substitute-only/forbidden). `herdDiscipline` computes `rationOutput = completeness.outputMultiplier * (1 - rationDebit)` and multiplies `gainMultiplier` (`:302`), so missing lines check growth. `rationSwitchPenalty` uses `RATION_TRANSITION_DAYS = 7` (`livestock-ration.ts:374`) and returns `healthPenaltyPerDay: 0.6`; `herdDiscipline:373-378` adds it to `healthPenalty`, never to `gainMultiplier`. Cattle phase discipline at `:356` grades the caller-supplied `feedLot.phase` (from `registry-livestock.ts:534-537`) against `cattlePhaseForAgeDays`, so the declared label controls the penalty — contradicting the in-source comment that a caller cannot restore gain by choosing a convenient phase. Findings **F103-02 (Medium)** and **F103-03 (Medium)** are recorded in [findings-and-fixes.md](findings-and-fixes.md). No runtime probe was run.
