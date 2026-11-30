# Stage 2 — Gain math

**Verdict:** Partially functional. Feed conversion and daily gain ceiling drive real liveweight, but the documented sudden-switch loss does not reach gain (F103-02).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| FCR / gain ceiling | `src/farmbench/engine/livestock-growth.ts#feedConversionAtWeight`, `#dailyGainCeilingKg` | source-verified | pass |
| Live liveweight mutation | `engine/livestock-husbandry.ts#herdDiscipline` produces `gainMultiplier` used in Night growth | source-verified | pass |
| Switch loss reaches gain | `livestock-ration.ts#rationSwitchPenalty:380-391` returns `healthPenaltyPerDay:0.6`; `herdDiscipline:372-378` adds only to `healthPenalty`, leaving `gainMultiplier` unchanged | source-verified | **F103-02** |

## Complete trace

- **Exposed / reachable / executed:** feeding tools and Night growth live; ration components and fill state persist.
- **Effective:** poor ration (`evaluateRation` completeness/output multiplier) and missed cattle phase reduce `gainMultiplier`, so sale weight falls. The switch penalty only raises `healthPenalty` and emits a notice; gain untouched during the 7-day acidosis window (F103-02).
- **Observable/recoverable:** notices disclose switch; no weight projection reflects it.
- **Settled/durable:** liveweight persists; invariants bound weight/head.
- **Repeatable/economical:** second batch works; switch-loss economics mispriced (F103-02).
- **Finding link:** F103-02.

## Renewal (current source)

Renewed 2026-11-30: F103-02 open — acidosis penalty does not touch `gainMultiplier`. Current symbols: `breedable`, `breedingSpeciesForHerd`, `rationSwitchPenalty`, `herdDiscipline`, `cattlePhaseGainFactor`. Historical stage analysis above is retained.
