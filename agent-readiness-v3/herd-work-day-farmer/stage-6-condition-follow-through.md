# Stage 6 — Condition follow-through

## Intended behavior

`lat.md/nutrient-herd-detail.md#Body condition and hazards` says `bodyConditionScore` and
`bcsTrend` report condition and direction, and `feedHazardTrigger` flags dangerous feed.
`lat.md/nutrient-herd-detail.md#Reserves and mortality` says `conditionDrift` ties
reserves to condition. `lat.md/livestock-systems.md#Nutrition and growth` ties condition
to mortality and welfare. After a muster reveals true weight, the herd's condition and
feed-hazard picture should follow through into these systems.

## What works now

- The underlying helpers are real and wired. `bodyConditionScore` maps weight/target
  ratio to 1-5 (`src/farmbench/engine/livestock-depth.ts:9-16`); the Night herd tick uses
  it (or `conditionScoreFromHealth` for species without a growth ratio) to set the
  condition score that drives condition mortality
  (`src/farmbench/engine/livestock-tick.ts:692-700`). `conditionDrift` is applied in the
  daily herd update using feed/water sufficiency, health and thermal stress
  (`src/farmbench/engine/livestock.ts:250-261`; function at
  `src/farmbench/engine/livestock-reserves.ts:124-169`).
- `bcsTrend` computes a least-squares slope with a steady dead band
  (`src/farmbench/engine/livestock-depth.ts:35-68`); `track_condition` seeds the bounded
  14-entry history and `get_welfare_report` publishes the trend
  (`src/farmbench/tools/registry/animal-care.ts:527-577`, `:487-521`; Night append at
  `src/farmbench/engine/livestock-tick.ts:947-954`). Probe: `track_condition` returned a
  one-entry history and `get_welfare_report` returned a `bcsTrend` block.
- Feed hazards are live: the Night tick checks the active feed lot, downgrades ration
  quality and posts a named `FEED_HAZARD_LOT` notice through `feedHazardLotNotice`
  (`src/farmbench/engine/livestock-tick.ts:656-687`; helper at
  `src/farmbench/engine/livestock-depth.ts:82-130`).

## What is broken or missing now

- **HW-14 (Low).** The muster does not connect to the trend. Weigh changes
  `avgWeightKg` (`src/farmbench/engine/herd-work.ts:186-198`), which the Night tick reads
  into `conditionScore`, but `conditionScoreHistory` is only seeded by the separate
  `track_condition` tool. Without that extra discovery, `bcsTrend` reports "too few
  scores to call a trend" forever and the agent cannot see the condition follow-through
  that a weigh was supposed to reveal. Probe: BCS history length was 0 immediately after
  a weigh.
- **HW-7 (residual).** Condition is reported by `get_herd_status` as
  `herd.conditionScore ?? conditionScoreFromHealth(...)`
  (`src/farmbench/tools/registry/foundation.ts:161-163`), which can disagree with the
  weight-derived BCS used by the tick before the first tick. The core observation carries
  no condition or trend field at all (`src/farmbench/engine/observe.ts:189-206`,
  `:684-724`), so a text-only agent must call two extra tools to reconstruct the picture.

## Exact fixes

1. Seed/refresh `conditionScoreHistory` from the weigh session as described in stage 3,
   using `nextBcsHistory` (`src/farmbench/engine/livestock-depth.ts:137-155`), so the
   muster itself starts the trend.
2. Add `conditionScore` and a `bcsTrend` summary to `HerdObservation`
   (`src/farmbench/engine/observe.ts:189-206`, `:684-724`) and align `herdStatus`
   (`src/farmbench/tools/registry/foundation.ts:161-163`) with the tick's
   weight-derived score so the two views cannot disagree.
