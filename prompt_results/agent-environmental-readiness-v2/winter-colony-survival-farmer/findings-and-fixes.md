# Findings and fixes — winter-colony-survival farmer (re-run vs current source)

Severity order High → Medium → Low. Evidence labels: [S] source-verified, [R] runtime-probed, [C] committed-artifact.

## F37-01 — High — No profitable fixed-seed overwintering season
**[C]** `docs/reference/scripted-year-baseline.json` seeds 1–3 all `profitable:false`. **[S]** `lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:13-19` has no winter-survival lens.
**Fix:** add a `winter_survival` careful/control driver to `ENVIRONMENTAL_LENSES` with published NAV/profit and survivor deltas.

## F37-02 — Medium — `apiaryWinterSurvivors` is notice-only, not the settlement authority
**[S]** `calibrated-livestock.ts#apiaryWinterSurvivors:326` is referenced only at `bees.ts:1380` (expected-survivor number) and `:1427` (notice text). Actual removals use per-colony `winterLossFraction` rolls at `bees.ts:1382-1407`, so the calibrated expectation does not govern which colonies die.
**Fix:** make the calibrated expectation authoritative in the removal loop, or rename/document the helper as advisory only.

## F37-03 — Medium — Day-1 queen-failure checkpoint preempts orientation
**[S]** `bees.ts:951` sets `queenCheckpointDays = [1,120,240]`; failure probability `1-(1-0.175)^(1/3) ≈ 0.062` per checkpoint (`apiary.json:24`). A colony can go queenless on day 1 before the agent can observe/feed it.
**Fix:** move the first checkpoint past the first observable briefing (e.g. day 30).

## F37-04 — Low — Feed reserve quantities absent from `get_apiary_quality`
**[S]** `foundation.ts#apiaryQuality:609-663` exposes `beeFeedTicksRemaining` ETA but not `syrupReserveKg`, `winterFeedDeficitKg` or `starvationTicks`, which `ApiaryObservation:948+` carries.
**Fix:** add the three fields to the quality row.

## Previously reported, now resolved / no longer reproducing (verified this run)
- Calibrated winter-loss band and `CALIBRATED_APIARY` values live: [R] survivors(10)=7, survivors(100)=70 — confirmed.
- Day-60/autumn ration deficit and feed-tick starvation live (`bees.ts:1263-1321`, `:803-826`; `operational-rule-helpers.ts:78`) — **[S]** confirmed.
- Queen failure and requeening recovery live (`apiary.json:24-26`, `bees.ts:940-975`) — **[S]** confirmed (day-1 timing retained as F37-03).
- Seasonal Varroa growth and spring survivor propagation live: [R] `varroaSeasonFactor(190)=1`; `bees.ts:1115-1116`, `:1413-1417` — confirmed.
