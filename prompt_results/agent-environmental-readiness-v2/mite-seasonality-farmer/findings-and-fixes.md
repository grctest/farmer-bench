# Findings and fixes — mite-seasonality farmer

Severity order: High → Medium → Low. Source-verified; season-factor and winter-loss values runtime-probed.

## F39-01 — High — No profitable fixed-seed seasonal-treatment season

**Evidence:** `docs/reference/scripted-year-baseline.json:16-20`; no mite scenario in `mechanicScenarios:47+`; no mite lens in `lifecycle-drivers-environmental.ts:13-19`.
**Fix:** publish a careful/control `mite_seasonality` season with profit, mite and condemnation deltas.

## F39-02 — Medium — Mite alert fires all summer irrespective of infestation

**Evidence:** `bees.ts:766-775` predicate `miteLevel > 0.25 || varroaSeasonFactor >= 0.7`; `varroaSeasonFactor(190)=1` (probed) so the second clause is true across warm months at any mite load.
**Fix:** gate on `ApiaryObservation.miteDynamics.predictedThresholdDay` (`observe.ts:984-989`).

## F39-03 — Medium — Treatment-season perception split across tools

**Evidence:** `foundation.ts#apiaryQuality:563-620` returns `miteLevel` but not `varroaSeasonFactor`/`miteDynamics`; `ApiaryObservation:948` has them.
**Fix:** add both fields to the quality row.

## F39-04 — Low — 56-day withdrawal is a hard season-level commitment

**Evidence:** `apiary.json:20-21` (42+14 days); `registry-livestock-bees-actions.ts:561-564`; `honeyTradeBlocked` blocks through `lotHoldUntilTick` (`registry-apiary-harvest.ts:254-260`).
**Fix:** surface the exact sale-block date in `get_bee_treatment_guard` and `get_apiary_quality`.

## Resolved since older audit folders

Seasonal Varroa growth, efficacy/withdrawal application, forced-treatment condemnation and standing hit, and sale blocking are all live and calibrated in current source.
