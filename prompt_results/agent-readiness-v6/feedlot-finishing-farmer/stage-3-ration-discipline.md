# Stage 3 — Ration discipline

**Verdict:** Partially functional. Ration completeness is state-derived and bites, but the switch penalty is health-only and a caller-declared `phase` label can still avoid the age-derived gain discount (F103-02/F103-03).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Ration completeness | `src/farmbench/engine/livestock-ration.ts#evaluateRation`; `herdDiscipline:290-302` multiplies `gainMultiplier` by `rationOutput` | source-verified | pass |
| Switch penalty / transition days | `livestock-ration.ts#RATION_TRANSITION_DAYS` (7), `#rationSwitchPenalty:380-391` (0.6/day) | source-verified | **F103-02** |
| Caller phase persisted | `registry-livestock.ts:571-576` accepts `phase` from input; written to feed seam at `:743` | source-verified | **F103-03** |
| Phase graded by label | `herdDiscipline:350-363` grades `feedLot.phase` against `cattlePhaseForAgeDays` | source-verified | **F103-03** |
| Inert phaseGainFactor | computed at `registry-livestock.ts:613-615`, stored at `:810`, no live consumer | source-verified | **F103-03** |

## Complete trace

- **Exposed / reachable / executed:** `manage_livestock action=feed` registered once; components, phase and bunk persisted.
- **Effective:** missing ration lines cut gain through `evaluateRation`. Two defects remain: (1) the 7-day acidosis penalty is added to `healthPenalty` only, not `gainMultiplier` (`:372-378`); (2) the feed handler persists a caller `phase` and the nightly grader trusts that label rather than re-deriving from `herd.daysSinceBirth`, so a convenient or omitted label avoids the phase discount. The new `phaseGainFactor` is inert.
- **Observable/recoverable:** notices disclose switch/phase; both failures economically exploitable and non-crashing.
- **Settled/durable / repeatable:** feed state persists; bounded ration records; second cycle works.
- **Finding links:** F103-02, F103-03.

## Renewal (current source)

Renewed 2026-11-30: F103-03 open — caller `phase` persisted; `phaseGainFactor` has no consumer. Current symbols: `breedable`, `breedingSpeciesForHerd`, `rationSwitchPenalty`, `herdDiscipline`, `cattlePhaseGainFactor`. Historical stage analysis above is retained.
