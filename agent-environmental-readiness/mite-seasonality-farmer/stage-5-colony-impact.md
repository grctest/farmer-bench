# Stage 5 — Colony impact: do uncontrolled mites weaken colonies and raise winter loss?

This stage asks whether neglected mites have real biological consequences: weaker colonies, less honey, and higher winter loss. [[lat.md/livestock#Livestock and apiary#Apiary]] advertises a calibrated "winter-loss curve" alongside Varroa treatment economics, and [[lat.md/weather]] supplies the seasonal context.

## What works — the local health/honey coupling is real

- `updateColony` (`src/farmbench/engine/bees.ts:183-208`) contains the damage mechanism: when `miteLevel > 0.5`, `healthPct = max(0, healthPct - 5)` per tick (`bees.ts:201-206`), versus `+1` per tick when mites are below that threshold. Honey gain is `nectarFlow × population/10000 × healthPct/100 × forageWeather` (`bees.ts:191-196`), so a high-mite colony's health loss directly cuts honey production. `valueCents` is recomputed from population × health each tick (`bees.ts` return block ~`936-940`). This is genuine state mutation and settlement, not a notice.
- Winter feed stress is real: outside the nectar season the apiary tick consumes honey/syrup, tracks `winterFeedDeficitKg`, and on `nectar_season_start_day` applies `healthPct − shortfallKg` and a population loss fraction up to 25% of the target (`bees.ts:860-905`). The `apiary:feed` alert (`bees.ts:568-577`) and `beeFeedTicksRemaining` projection give the agent a chance to prevent it.

## What is broken or missing

- **The mite damage branch is unreachable from normal play.** As established in stage 2, `miteLevel` asymptotes at ~0.1005 from the catalog start, far below `0.5`, so neither the −5/tick health damage nor the `apiary:mite` alert (`>0.4`, `bees.ts:552-557`) ever fires. The unit tests that exercise `miteLevel: 0.9`/`1` inject the value by hand (`tests/unit/agent-readiness-v2-crossfile.test.ts:37`, `tests/unit/agent-readiness-wave-h.test.ts:75`); they do not demonstrate that the simulation can produce it.
- **No mite-driven winter loss.** `apiaryWinterSurvivors(hives)` and `CALIBRATED_APIARY.winterLossPct: {min:25,max:35}` (`src/farmbench/engine/calibrated-livestock.ts:283-291,312-319`) have no production caller; `bees.ts:3-8` merely re-exports them. Live winter loss is feed-shortfall driven (`bees.ts:886-905`), not a function of mite load. A heavily infested colony that is well fed suffers no extra winter mortality. [[lat.md/livestock#Livestock and apiary#Apiary]]'s "winter-loss curve" claim is therefore aspirational for this lens.
- **Varroa-treatment economics constants are dead too.** `varroaTreatmentCentsPerHive: 800`, `varroaEfficacyPct: {min:80,max:95}`, and `varroaWithdrawalDays: 56` (`calibrated-livestock.ts:288-290`) are never read; the live values come from the low-confidence `apiary.json` estimate. `annual_queen_failure_probability: 0.175` (`apiary.json`) and queenless mortality (`bees.ts:683`) are the dominant colony-loss channel instead.

## Fix pointer

See F-01, F-02 and F-03 in [findings-and-fixes.md](findings-and-fixes.md): make mites reach the damage threshold in warm months, wire `apiaryWinterSurvivors`/`winterLossPct` into the winter colony update as a mite-conditioned multiplier, and add a seeded neglected-vs-treated winter-survival counterfactual.
