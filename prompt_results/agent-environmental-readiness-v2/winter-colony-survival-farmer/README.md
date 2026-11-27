# Winter-colony-survival farmer — agentic-readiness audit

**Verdict: Ready on mechanics; profitability unproven.** Winter loss, feed-shortfall starvation, queen failure/requeening, Varroa carryover and spring build are all live in current source and reach colony counts, honey flow and contract settlement. The calibrated `apiaryWinterSurvivors` helper itself only feeds the loss notice (actual removals come from per-colony `winterLossFraction` rolls), and one queen-failure checkpoint fires on day 1 before the agent can orient.

**Lens/persona.** Feed colonies, manage Varroa before winter, requeen queenless hives, plan spring splits around survivors. Honey-only apiary, seed 1, public tools, no live provider.

## What works (source-verified)

- `calibrated-livestock.ts#CALIBRATED_APIARY:296` pins winter loss 25–35 %; `#apiaryWinterSurvivors:326` and `#winterLossFraction:374` (base midpoint 0.30 + 0.2×feed deficit + 0.25×mites + 0.15 queenless, capped 0.9) are live. Runtime probe: survivors(10)=7; prepared loss 0.313, neglected (deficit+mites+queenless) 0.8.
- `bees.ts#createApiarySystem:1370-1431` removes colonies at day-365 night from seeded Bernoulli rolls against `winterLossFraction`, persists `winterLossAppliedYearIndex`/`springSurvivors`, and emits `APIARY_WINTER_LOSS`.
- Feed: `beeswinter-storage.ts#settleApiaryWinterAndStorage:14` assesses the accumulated deficit at day 365 and at the nectar-season start (day 60) (`:56-70`), and applies starvation health/population loss from `beeFeedTicksRemaining` (`operational-rule-helpers.ts:78`) once the ETA hits zero (`:72-88`). Catalog `winter_feed_target_kg=15`.
- Queen: checkpoints days 1/120/240 with probability derived from `annual_queen_failure_probability=0.175` (`bees.ts:951-973`); requeening sets `requeenUntilTick = ticks + requeening_recovery_days*4` (`registry-livestock-bees-actions.ts:807-808`) and recovery is applied at `:1187-1201`.
- Varroa: `varroaSeasonFactor` (`apiary-quality.ts:88`; probe day 190=1.0, day 15=0.082) drives mite growth at `bees.ts:1114-1118`, and mite load raises winter loss via `winterLossFraction`.
- Spring: survivors feed `effectiveHives`/`rentedHivesForField` (`bees.ts:667,689`) and contract delivery.

## What is broken or missing

1. **High** — No published profitable fixed-seed overwintering season (`scripted-year-baseline.json:16-20`; no winter lens in `lifecycle-drivers-environmental.ts:13-19`).
2. **Medium** — `apiaryWinterSurvivors` (`calibrated-livestock.ts:326`) is used only in the notice text (`bees.ts:1380,1427`); colony removals come from `winterLossFraction` + per-colony rolls. Fix: use the calibrated expectation as the settlement authority or rename the helper as advisory.
3. **Medium** — The first queen-failure checkpoint is day 1 morning (`bees.ts:951`), before the agent has a single round to feed/treat/requeen. Fix: move it after the first observable alert.
4. **Low** — `get_apiary_quality` omits `starvationTicks`, `syrupReserveKg` and `winterFeedDeficitKg` (present in `ApiaryObservation:948`). Fix: add them.

## Stage documents

[1 Orientation](stage-1-orientation.md) · [2 Winter survival curve](stage-2-winter-survival-curve.md) · [3 Feed shortfall](stage-3-feed-shortfall.md) · [4 Queen failure](stage-4-queen-failure.md) · [5 Varroa carryover](stage-5-varroa-carryover.md) · [6 Spring build](stage-6-spring-build.md) · [7 Profit](stage-7-profit.md) · [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols

`lat.md/livestock.md#Apiary#Winter ration and honey storage`, `lat.md/nutrient-herd-detail.md`, `lat.md/community-welfare.md#Community standing`; `calibrated-livestock.ts#apiaryWinterSurvivors/#winterLossFraction`, `bees.ts#createApiarySystem`, `bees-winter-storage.ts#settleApiaryWinterAndStorage`, `operational-rule-helpers.ts#beeFeedTicksRemaining`, `apiary-quality.ts#varroaSeasonFactor`.

## Method / constraints

Docs read first; all mechanics source-verified; pure-function probes via Node v26 type-stripping; no full season (Bun unavailable), no live provider, no files modified outside the assigned output folder.
