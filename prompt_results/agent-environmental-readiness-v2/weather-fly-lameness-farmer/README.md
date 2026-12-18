# Weather-fly-lameness farmer - environmental readiness audit (re-audit)

Lens: hot months drive fly-strike, wet months drive footbath and lameness
pressure, and shearing gives heat and fly relief. Fixed seed, 365 days, public
tools.

This is a static re-audit of the current working tree (including uncommitted
remediation changes) after remediation. No 365-day season run, no test suite
and no live model provider was executed (operator compute limit), so every
claim below is **source-verified** or **committed-artifact**; nothing is
labelled **runtime-probed**.

Evidence labels: **source-verified** (read in `src/`), **committed-artifact**
(committed JSON/MD data), **historical** (a prior report's claim, re-checked
here), **runtime-probed** (none in this re-audit).

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-fly-pressure.md](02-fly-pressure.md) |
| 3 | [03-lameness-pressure.md](03-lameness-pressure.md) |
| 4 | [04-shearing.md](04-shearing.md) |
| 5 | [05-hygiene.md](05-hygiene.md) |
| 6 | [06-condition.md](06-condition.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Fly season, shearing relief, footbath stamps and paid barn hygiene are real
state mutations backed by the Night tick. The lens is still not safe for an
agent to play:

- **High, still present:** any `parasiteProgramme` record - including a
  footbath-only one or a free `housing_check` - makes the herd skip the
  unmanaged fly-strike branch, the no-FEC leg, the lice/mange leg and the
  per-herd lameness score. One cheap action suppresses the largest husbandry
  hazard (`livestock-husbandry.ts#herdDiscipline`, `#programmePenalties`).
- **High, new:** `manage_livestock action=housing_check` is free, unguarded and
  heals `+0.5` health per call with no cap, so repeated calls erase any health
  penalty (`registry-livestock-parasites.ts`, lines 313-334).
- Medium gaps: the new `flyRiskBand` observation compares a day-of-year with an
  absolute ordinal (always "high" from year 1); the preventive-health
  `lameness_score`/`fec` diagnostics are record-only; the parasite action set is
  absent from the tool description; wet-season lameness cannot reach its own
  penalty threshold on a healthy herd.

Previous audit's five findings: **0 resolved, 2 partially resolved, 3 still
present**. This re-audit adds **13 new findings** (1 High, 4 Medium, 8 Low).

## Key sources

`src/farmbench/engine/livestock-husbandry.ts#programmePenalties`,
`#herdDiscipline`, `#shearReliefActive`, `#SHEAR_HEAT_RECOVERY_SHARE`,
`#FLY_WINDOW_DAYS`, `#FLY_SEASON_MIN_TEMP_C`, `#isFlySeason`,
`#lamenessScoreForHerd`, `#recordFootbath`;
`src/farmbench/engine/predation.ts#checkBarnHygiene`,
`#predationIntroductionMultiplier`;
`src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`;
`src/farmbench/engine/livestock-depth.ts#bodyConditionScore`, `#bcsTrend`;
`src/farmbench/engine/observe-views.ts#projectHerdBlocks`;
`src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions`;
`src/farmbench/tools/registry/animal-care.ts#animalCareEntries`;
`src/farmbench/engine/weather.ts#dailyWeather`, `#weatherForRunDay`;
`lat.md/livestock-systems.md#Welfare and husbandry`.
