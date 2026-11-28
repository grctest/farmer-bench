# Stage 3 — Ration discipline

**Verdict:** Partially functional. Ration completeness is state-derived and bites, but the switch penalty is health-only and a caller-supplied `phase` label can avoid the age-derived gain discount (F103-02/F103-03).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Ration completeness | `src/farmbench/engine/livestock-ration.ts#evaluateRation`; `herdDiscipline:290-302` multiplies `gainMultiplier` by `rationOutput` | source-verified | pass |
| Switch penalty / transition days | `livestock-ration.ts#RATION_TRANSITION_DAYS:374` (7), `#rationSwitchPenalty:380-391` (0.6/day) | source-verified | **F103-02** |
| Caller phase persisted | `src/farmbench/tools/livestock/registry-livestock.ts:533-538` accepts `phase` from input; `:770` writes `feedPhase: phase ?? expectedCattlePhase` | source-verified | **F103-03** |
| Phase graded by label | `herdDiscipline:348-361` grades `feedLot.phase` against `cattlePhaseForAgeDays` | source-verified | **F103-03** |

## Complete trace

- **Exposed / reachable / executed:** `manage_livestock action=feed` is registered once; components, phase and bunk are persisted.
- **Effective:** missing ration lines cut gain through `evaluateRation`. Two defects remain: (1) the 7-day acidosis penalty is added to `healthPenalty` only, not `gainMultiplier` (`herdDiscipline:372-378`); (2) the feed handler persists a caller `phase`, and the grader trusts that label rather than re-deriving it from `herd.daysSinceBirth`, so a convenient label avoids the phase discount.
- **Observable/recoverable:** notices disclose switch/phase; both failures are economically exploitable and non-crashing.
- **Settled/durable:** feed state persists; bounded ration records.
- **Repeatable/economical:** second cycle works; switch loss and phase discount are under-enforced.
- **Finding links:** F103-02, F103-03.
