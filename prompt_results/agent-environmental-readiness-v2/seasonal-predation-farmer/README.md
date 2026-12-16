# Seasonal-predation farmer - environmental readiness audit

Lens: predator activity peaks on seeded seasonal bands and introductions drive
disease, so nightly losses vary with the calendar. Fixed seed, 365 days, public
tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-seasonal-risk.md](02-seasonal-risk.md) |
| 3 | [03-introductions.md](03-introductions.md) |
| 4 | [04-housing-hygiene.md](04-housing-hygiene.md) |
| 5 | [05-nightly-losses.md](05-nightly-losses.md) |
| 6 | [06-observation.md](06-observation.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Seasonal predator bands, fox raids, introduction multipliers, paid hygiene and
nightly kill/injury settlement are real and wired. Two divergent risk
projections coexist and realized loss is not structured in the observation. One
High, two Medium, two Low.

## Key sources

`src/farmbench/engine/predation.ts#PREDATOR_PROFILES`, `#predationRisk`,
`#predationRiskBand`, `#predationRiskView`, `#predationIntroductionMultiplier`,
`#checkBarnHygiene`; `src/farmbench/engine/livestock.ts` (fox_raid event, line
385); `src/farmbench/engine/livestock-tick.ts` (lines 738-960, 1150-1155);
`lat.md/community-welfare.md#Housing and pasture`.
