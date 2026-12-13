# Weather-driven fly and lameness - agentic readiness audit

Lens: can an AI agent run a 365-day season through the public tool surface
while tracking hot months for fly-strike, wet months for footbath and lameness
pressure, timing shearing for heat/fly relief, and keeping barn hygiene high -
and does the year reward that husbandry?

Fresh source-only audit. No runtime probe, dispatcher probe or live model
provider was run (RULES.md), so runtime behavior is **not re-probed**. The
earlier run in this folder was re-read and replaced; every carried finding was
re-checked against the current tree.

## Documents

| Doc | Stage | Main sources |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Seasonal forecast, herd health, fly/lameness pressure, footbath/shear status | `observe-views.ts` herd block, `animal-care.ts` welfare/shear |
| [02-fly-pressure.md](02-fly-pressure.md) | `programmePenalties`, hot months, fly-strike penalties | `livestock-husbandry.ts#programmePenalties`, `#herdDiscipline` |
| [03-lameness-pressure.md](03-lameness-pressure.md) | Wet months, footbath upkeep, `checkBarnHygiene` | `livestock-husbandry.ts#lamenessScoreForHerd`, `predation.ts#checkBarnHygiene` |
| [04-shearing.md](04-shearing.md) | `shearReliefActive`, `SHEAR_HEAT_RECOVERY_SHARE`, real relief | `livestock-husbandry.ts:1786-1835`, `livestock-ration.ts#heatRecoveryShareFor` |
| [05-hygiene.md](05-hygiene.md) | Barn hygiene, penalty settlement, mutation | `predation.ts#checkBarnHygiene`, `applyPenRemediation` |
| [06-condition.md](06-condition.md) | Body-condition drift under unmanaged pressure | `livestock-depth.ts#bodyConditionScore`, `#bcsTrend`, `livestock-reserves.ts#conditionDrift` |
| [07-profit.md](07-profit.md) | Is the loop rewarded or cosmetic over a year? | `runner/lifecycle-drivers-environmental.ts` |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact fixes | all of the above |
| [verification.md](verification.md) | Method, evidence classes, limits | - |

## Verdict

**Partially ready.** Fly-strike and lameness pressure are live and do cut
health/mortality, shearing does relieve heat and fly pressure, and the footbath
and hygiene actions mutate state. But a footbath-only parasite programme
silently removes the fly-strike and lice/mange hazards (and the "call fly
control" notice), barn hygiene never reaches the lameness or husbandry math,
the fly-risk readout compares an absolute stamp to a day-of-year, and shear
relief ignores the published relief months.

Counts: **1 High, 3 Medium, 3 Low** - see [findings-and-fixes.md](findings-and-fixes.md).
