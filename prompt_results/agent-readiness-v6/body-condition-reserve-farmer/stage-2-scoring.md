# Stage 2: Scoring — body-condition and reserve farmer

## Stage verdict

Fully functional (source-verified).

## Scope

Body-condition derivation and bounded history per species/detail level; trend starts from real scores and updates on Night.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Condition score and trend in herd status | source-verified |
| Reachable | Herd detail seam | source-verified |
| Executed | `bodyConditionScore`/`conditionScoreFromHealth` compute score; Night updates history | source-verified |
| Effective | Weight-based vs health-derived condition per species; bounded history | source-verified |
| Observable | `bcsTrend` published | source-verified |
| Settled | Persisted in herd state | source-verified |
| Repeatable | Night updates deterministic | source-verified |

## Positive path

A weight-based species reports a real BCS whose trend moves with Night condition changes.

## Negative / guard path

Health-derived species fall back to `conditionScoreFromHealth`; empty history yields a neutral trend.

## Exact source citations

- src/farmbench/engine/livestock-depth.ts#bodyConditionScore#bcsTrend
- src/farmbench/engine/livestock-reserves.ts#conditionScoreFromHealth
- src/farmbench/engine/livestock-tick.ts#advanceHerdForTick

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
