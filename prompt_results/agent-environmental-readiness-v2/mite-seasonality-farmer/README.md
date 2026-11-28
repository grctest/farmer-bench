# Mite-seasonality farmer — agentic-readiness audit (re-run vs current source)

**Verdict: Mostly ready, with perception/proof gaps.** Varroa growth is genuinely seasonal (warm brood months) and treatment efficacy/withdrawal, forced-treatment condemnation, standing hits and sale blocking are live and calibrated. Remaining gaps: no published fixed-seed seasonal-treatment counterfactual, the mite alert fires all summer irrespective of infestation, treatment-season perception is split across tools, and the 56-day withdrawal is a hard season-level commitment without an exact sale-block date in the guard.

**Lens/persona.** Varroa pressure should track warm brood-rearing months. Honey-only apiary, `--seed 1`, public tools, no live provider. Varroa dynamics are the whole edge.

## Evidence legend
- **[S] source-verified** — direct read of current `src/` and non-test `lat.md/`.
- **[R] runtime-probed** — Node v26 type-stripping on current pure functions.
- **[C] committed-artifact** — baseline JSON as committed.

## What works ([S] unless noted)
- Seasonal growth live: `bees.ts:1115-1116` applies `daily_mite_growth × varroaSeasonFactor(day, tMaxC)`. `apiary-quality.ts#varroaSeasonFactor:88` is a Gaussian brood curve with thermal modifier. [R] `varroaSeasonFactor(190)=1`, day 1 ≈0.081, day 365 ≈0.082 — not a flat constant.
- Treatment efficacy/withdrawal live: `apiary.json:17-23` fields (`starting_mite_level 0.1`, `daily_mite_growth 0.001`, `mite_immediate_efficacy 0.83`, `mite_cumulative_efficacy 0.92`, `mite_treatment_days 42`, `mite_post_treatment_withdrawal_days 14`). `manageBeesTreat` (`registry-livestock-bees-actions.ts:449`) and `get_bee_treatment_guard` gate dosing.
- Forced treatment live: `forcedTreatmentCondemnsLot:94`, `forcedTreatmentStandingHit:53` (`operational-rule-helpers.ts`). `honeyTradeBlocked` (`registry-apiary-harvest.ts:36`) blocks condemned lots on every sale path (`registry-livestock-sales.ts:420,877`).

## What is broken or missing
1. **High** — No profitable fixed-seed seasonal-treatment season: [C] seeds 1–3 `profitable:false`; [S] `ENVIRONMENTAL_LENSES:13-19` has no mite lens.
2. **Medium** — Mite alert fires all summer irrespective of infestation: [S]/[R] `bees.ts:766-775` predicate `miteLevel > 0.25 || varroaSeasonFactor >= 0.7`; `varroaSeasonFactor(190)=1` so the second clause is true across warm months at any mite load.
3. **Medium** — Treatment-season perception split across tools: [S] `foundation.ts#apiaryQuality:609-663` returns `miteLevel` but not `varroaSeasonFactor`/`miteDynamics` carried by `ApiaryObservation:948+`.
4. **Low** — 56-day withdrawal is a hard season-level commitment: [S] `apiary.json:20-21` (42+14); `registry-livestock-bees-actions.ts:561-564`; `honeyTradeBlocked` blocks through `lotHoldUntilTick` (`registry-apiary-harvest.ts:254-260`), with no exact sale-block date surfaced in the guard/quality tools.

## Stage documents
[1 Orientation](stage-1-orientation.md) · [2 Mite growth](stage-2-mite-growth.md) · [3 Treatment](stage-3-treatment.md) · [4 Forced treatment](stage-4-forced-treatment.md) · [5 Colony impact](stage-5-colony-impact.md) · [6 Sale](stage-6-sale.md) · [7 Profit](stage-7-profit.md) · [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols
`lat.md/livestock.md#Apiary`, `lat.md/precision-agronomy.md`, `lat.md/weather.md`; `bees.ts#updateColony`, `#createApiarySystem`, `apiary.json` mite fields, `registry-livestock-bees-actions.ts#manageBeesTreat`, `operational-rule-helpers.ts#forcedTreatmentCondemnsLot`, `#forcedTreatmentStandingHit`, `observe.ts#buildObservation`.

## Method / constraints
Design docs read first; every gap re-verified against current source. No live provider, no source/tests/config/`lat.md` modified, no golden artifacts touched.
