# Stage 2: Scoring — body-condition-reserve-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Body-condition derivation and bounded history per species/detail level; trend starting from real scores and updating on Night.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Weight-based BCS | `bodyConditionScore` and `bcsTrend` in `livestock-depth` | source-verified |
| Health-derived BCS | `conditionScoreFromHealth(herd.healthPct)` used in herd status | source-verified |
| Persistence | `conditionScoreHistory` is a bounded herd-state field | source-verified |
| Trend | `bcsTrend(history)` published directly in `herdStatus` | source-verified |
| Night update | `advanceHerdForTick` and `updateLivestock` advance condition from sufficiency | source-verified |
| Species/detail split | Depth helpers are realism-oriented; standard status uses health-derived score | source-verified |
| Invariants | Livestock invariants bound health and reserves | source-verified |
| Ledger / NAV | No direct posting for a score | source-verified |

## Positive path

A tracked herd's Night pass appends a bounded condition score, and status reports a trend derived from those real scores.

## Negative / guard path

A herd without tracking still gets a health-derived score; the two authorities are distinct but both published. No scoring defect found; the gap is visibility of tier detail (**BC-02**).

## Exact source citations

- src/farmbench/engine/livestock-depth.ts#bodyConditionScore#bcsTrend
- src/farmbench/engine/livestock-reserves.ts#conditionScoreFromHealth
- src/farmbench/engine/livestock-tick.ts#advanceHerdForTick
- src/farmbench/engine/livestock.ts#updateLivestock
- src/farmbench/tools/registry/foundation.ts#herdStatus

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage.
