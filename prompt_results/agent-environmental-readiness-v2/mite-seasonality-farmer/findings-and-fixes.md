# Findings and fixes — mite-seasonality farmer (re-run vs current source)

Severity order High → Medium → Low. Evidence labels: [S] source-verified, [R] runtime-probed, [C] committed-artifact.

## F39-01 — High — No profitable fixed-seed seasonal-treatment season
**[C]** `docs/reference/scripted-year-baseline.json` seeds 1–3 all `profitable:false`. **[S]** `lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:13-19` has no mite-seasonality lens.
**Fix:** publish a careful/control `mite_seasonality` season with profit, mite and condemnation deltas.

## F39-02 — Medium — Mite alert fires all summer irrespective of infestation
**[S]** `bees.ts:766-775` predicate `colony.miteLevel > WINTER_RISK_MITE_THRESHOLD || varroaSeasonFactor(state.clock.day) >= 0.7`. **[R]** `varroaSeasonFactor(190)=1`, so the second clause is true across warm months at any mite load — the alert loses its signal value exactly when treatment timing matters.
**Fix:** gate on `ApiaryObservation.miteDynamics.predictedThresholdDay` (`observe.ts:984-989`) or on actual `miteLevel` trend, not the seasonal factor alone.

## F39-03 — Medium — Treatment-season perception split across tools
**[S]** `foundation.ts#apiaryQuality:609-663` returns `miteLevel` but not `varroaSeasonFactor`/`miteDynamics`; `ApiaryObservation:948+` carries both. The agent cannot read seasonality from the primary quality tool.
**Fix:** add `varroaSeasonFactor` and `miteDynamics` to the quality row.

## F39-04 — Low — 56-day withdrawal is a hard season-level commitment
**[S]** `apiary.json:20-21` (42-day treatment + 14-day withdrawal); `registry-livestock-bees-actions.ts:561-564`; `honeyTradeBlocked` blocks through `lotHoldUntilTick` (`registry-apiary-harvest.ts:254-260`). The exact sale-block date is not surfaced in `get_bee_treatment_guard`/`get_apiary_quality`.
**Fix:** surface `lotHoldUntilTick`-equivalent sale-block day in both tools.

## Previously reported, now resolved / no longer reproducing (verified this run)
- Seasonal Varroa growth is live and not a flat constant: [R] `varroaSeasonFactor(190)=1` vs day 1 ≈0.081; `bees.ts:1115-1116` — confirmed.
- Treatment efficacy and withdrawal windows applied to mite levels and honey lots: `apiary.json:17-23`, `manageBeesTreat` — **[S]** confirmed.
- Forced-treatment condemnation and standing hit live: [S] `forcedTreatmentCondemnsLot:94`, `forcedTreatmentStandingHit:53` — confirmed.
- Sale blocking of condemned lots live across sale paths (`registry-apiary-harvest.ts:36`, `registry-livestock-sales.ts:420,877`) — **[S]** confirmed.
