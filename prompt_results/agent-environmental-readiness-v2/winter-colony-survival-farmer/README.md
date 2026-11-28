# Winter-colony-survival farmer — agentic-readiness audit (re-run vs current source)

**Verdict: Mostly ready, with proof/observability gaps.** Calibrated winter loss, day-60/autumn ration deficits, feed-tick starvation, queen failure/requeening, seasonal Varroa carryover and spring survivor propagation are all live and calibrated. Remaining gaps: no published fixed-seed overwintering counterfactual, `apiaryWinterSurvivors` is advisory rather than the settlement authority, a day-1 queen-failure checkpoint preempts orientation, and feed reserves are absent from `get_apiary_quality`.

**Lens/persona.** Winter loss, feed shortfalls and queen failure decide spring colony strength. Honey-only apiary, `--seed 1`, public tools, no live provider. Colony survival is the sole edge.

## Evidence legend
- **[S] source-verified** — direct read of current `src/` and non-test `lat.md/`.
- **[R] runtime-probed** — Node v26 type-stripping on current pure functions.
- **[C] committed-artifact** — baseline JSON as committed.

## What works ([S] unless noted)
- `calibrated-livestock.ts#apiaryWinterSurvivors:326` + `CALIBRATED_APIARY:296` are wired to `bees.ts:1380/1427` (advisory expectation). [R] survivors(10)=7, survivors(100)=70 (30 % calibrated loss midpoint).
- Day-365 night loss uses per-colony `winterLossFraction` rolls with `rationKg`, `feedDeficitKg`, `miteLevel`, `queenStatus` (`bees.ts:1381-1407`). `beeFeedTicksRemaining` (`operational-rule-helpers.ts:78`) drives starvation ticks (`bees.ts:1263-1321`, `:803-826`).
- Queen failure/requeening live: `annual_queen_failure_probability=0.175`, `queenless_population_loss_per_week=0.075`, `requeening_recovery_days=25` in `apiary.json:24-26`; checkpoints and recovery at `bees.ts:940-975`.
- Seasonal Varroa growth live: `daily_mite_growth × varroaSeasonFactor(day, tMaxC)` at `bees.ts:1115-1116`. [R] `varroaSeasonFactor(190)=1`, day 1 ≈0.08.
- Spring survivors propagate into honey flow and pollination contracts (`bees.ts:1413-1417`, settlement at `:1455-1570`).

## What is broken or missing
1. **High** — No profitable fixed-seed overwintering season published: [C] seeds 1–3 `profitable:false`; [S] `ENVIRONMENTAL_LENSES:13-19` has no winter lens.
2. **Medium** — `apiaryWinterSurvivors` is notice-only, not settlement authority: [S] used only at `bees.ts:1380,1427`; actual removals are per-colony `winterLossFraction` rolls (`:1382-1407`).
3. **Medium** — Day-1 queen-failure checkpoint preempts orientation: [S] `queenCheckpointDays=[1,120,240]` at `bees.ts:951`; ≈6.2 % failure per checkpoint from 0.175 annual.
4. **Low** — Feed reserve quantities absent from `get_apiary_quality`: [S] `foundation.ts:609-663` has ETA but not `syrupReserveKg`, `winterFeedDeficitKg`, `starvationTicks` (present in `ApiaryObservation:948+`).

## Stage documents
[1 Orientation](stage-1-orientation.md) · [2 Winter survival curve](stage-2-winter-survival-curve.md) · [3 Feed shortfall](stage-3-feed-shortfall.md) · [4 Queen failure](stage-4-queen-failure.md) · [5 Varroa carryover](stage-5-varroa-carryover.md) · [6 Spring build](stage-6-spring-build.md) · [7 Profit](stage-7-profit.md) · [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols
`lat.md/livestock.md#Apiary`, `lat.md/nutrient-herd-detail.md`, `lat.md/community-welfare.md`; `calibrated-livestock.ts#apiaryWinterSurvivors`, `#CALIBRATED_APIARY`, `bees.ts#createApiarySystem`, `operational-rule-helpers.ts#beeFeedTicksRemaining`, `apiary-quality.ts#varroaSeasonFactor`, `apiary.json#colony`.

## Method / constraints
Design docs read first; every gap re-verified against current source. No live provider, no source/tests/config/`lat.md` modified, no golden artifacts touched.
