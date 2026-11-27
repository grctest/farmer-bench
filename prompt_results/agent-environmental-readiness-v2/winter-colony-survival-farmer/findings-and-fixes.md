# Findings and fixes — winter-colony-survival farmer

Severity order: High → Medium → Low. Source-verified; numeric loss/survivor claims runtime-probed with Node type-stripping.

## F37-01 — High — No profitable fixed-seed overwintering season

**Evidence:** `docs/reference/scripted-year-baseline.json:16-20` (seeds 1–3 unprofitable); no winter lens in `lifecycle-drivers-environmental.ts:13-19`.
**Fix:** add a `winter_survival` careful/control driver with published NAV/profit and survivor deltas.

## F37-02 — Medium — `apiaryWinterSurvivors` is notice-only, not the settlement authority

**Evidence:** `calibrated-livestock.ts#apiaryWinterSurvivors:326` is referenced only at `bees.ts:1380,1427` (expected-survivor text); removals use per-colony `winterLossFraction` rolls at `bees.ts:1382-1407`.
**Fix:** make the calibrated expectation authoritative or rename the helper as advisory.

## F37-03 — Medium — Day-1 queen-failure checkpoint preempts orientation

**Evidence:** `bees.ts:951-973` includes day 1 in `queenCheckpointDays`; failure probability ≈0.062 per checkpoint from `annual_queen_failure_probability=0.175`.
**Fix:** move the first checkpoint past the first observable briefing (e.g. day 30).

## F37-04 — Low — Feed reserve quantities absent from `get_apiary_quality`

**Evidence:** `foundation.ts#apiaryQuality:563-620` has ETA but not `syrupReserveKg`, `winterFeedDeficitKg`, `starvationTicks`; `ApiaryObservation:948` has them.
**Fix:** add the three fields to the quality row.

## Resolved since older audit folders

Calibrated winter-loss band, day-60/autumn ration deficit settlement, feed-tick starvation, queen failure/requeening recovery, seasonal Varroa growth and spring survivor propagation are all live in current source.
