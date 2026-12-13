# Stage 7 - Profit

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365.
Runtime not re-probed. Evidence class: source-verified for mechanics;
**economic viability not established**.

## Reward channels (source-verified)

- **Right rate:** the MRTN recommendation is the band midpoint minus credits
  (`nutrient-recommendations.ts:643-666`); the builder warns
  `corn_underfed:rate_<r>_below_credited_rate_<x>` when the ordered rate is
  below it (`registry-work-orders.ts:1497-1505`).
- **Right time:** split-N efficacy 0.67 / 0.75 / 1.0
  (`nutrient-timing.ts:244-267`), fall/wet-spring retention
  (`nutrient-timing.ts:35-53`), top-dress cutoff
  (`registry-work-orders.ts:1328-1366`).

## Penalty channels (source-verified)

- **Over-application:** salt/fertilizer burn factors in
  `applyCropNutrientUptake` (`crop-nutrients.ts:270-300`, thresholds shared
  with `spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER`), plus the 250
  lb/ac N cap (`nutrient-timing.ts:445-457`).
- **Loss:** denitrification, leaching and runoff in the agronomy tick
  (`soil.ts` helpers called at `agronomy.ts:...`; `get_nitrogen_balance` shows
  the daily values, `observability.ts:2683-2730`).
- **Quality:** N sufficiency feeds `cropQuality` (`agronomy.ts:1975-2010`), and
  quality drives lot valuation.
- **Harvest export:** `settleCropNutrientsAtHarvest` draws pools down
  (`crop-nutrients.ts:331-413`).

## Settlement and durability

- Cash/inventory postings happen in the order-completion handlers
  (`crop-operations.ts:585-660` for fertilizer and lime).
- `computeNav` (`scoring.ts:1063-1069`) values inventory at par and growing
  crops with the published growing-crop haircut in the forced basis
  (`scoring.ts:1084-1110`).
- `scoreFarmRun` settles the opening-vs-terminal run (`scoring.ts:1334`),
  called by `state/nav.ts:59` and `persistence/run-store.ts:436`.
- Invariants run on every effect application (`effects.ts:115`) and at facade
  boundaries (`facade.ts:218`), so a corrupted nutrient pool fails closed.

## Repeat and terminal state

- The dispatcher pins the run at the horizon (`dispatcher.ts:1320-1346`) and
  offers `end_phase`/`advance_one_day` as enabling tools; `end_day` is
  reflection-only (`dispatcher.ts:1348-1375`).
- A second application/harvest cycle is structurally available because the
  same tools remain in `M/A/E` across the year and soil pools persist, but no
  runtime evidence exists in this re-run.

## Why profitability is not concluded

Source proves the reward/penalty wiring exists, not that a nitrogen-steward
policy nets positive cash over 365 days. Seed-1 or reference-farm profitability
would not prove this persona. A fixed-seed run through the public dispatcher
(not authorized here) plus terminal ledger/NAV/invariant inspection is needed.

## Stage verdict

**Not verifiable (economics).** Mechanics are supported; persona profitability
is unproven.
