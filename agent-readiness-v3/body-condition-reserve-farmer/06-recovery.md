# Stage 6: Recovery - reserve rebuilding, forage cover, condition rebound

## Intended behavior

Rebuild reserves after a shortfall, verify home-grown feed cover against a winter budget,
and see condition rebound after intervention. The design names `setForageBudget`,
`forageCoverDays`, `forageAlerts` (`lat.md/crops.md#Forage enterprise`), plus
`conditionDrift` repair (`lat.md/livestock-systems.md#Nutrition and growth`,
livestock-reserves.ts:139-169: adequate feed/water and good health add +0.02/day).

## What works now (seed 1)

- `manage_forage action=budget` works and settles intent. Probe:
  `{action:"budget", targetHeadDays:120, note:"winter reserve"}` returned OK with
  `{targetHeadDays:120, coverDays:0}`; `action:"status"` then showed
  `budget:{targetHeadDays:120, note:"winter reserve", setYearIndex:0, setDay:15}`,
  `availableKg:0`, `coverDays:0`, and `alerts:["forage:cover"]`. This is real state
  mutation (the `forage` seam budget field), and `forageAlerts` reaches
  `buildObservation` (`observe.ts:927`), so the low-cover warning is agent-visible.
- `forageCoverDays` (`forage.ts:657-666`) computes home-grown feed cover from bale lots
  vs species/head daily allowance; `setForageBudget` (forage.ts:610-635) floors and stores
  target head-days. Both are reachable via `manage_forage`.
- Reserve rebuilding settles: after a 14-day neglect the probe fed 500 kg and watered
  4000 L into a surviving herd (in a parallel run) and saw `feedReserveKg:500`,
  `waterReserveL:4000` and condition held at 5; `order_input` supplies additional feed
  lots for later top-ups. `conditionDrift` positive terms are live when feed/water
  sufficiency is 1 and health > 0.85 (livestock.ts:250-260).

## What is broken or missing now

- **F-06 (Low): recovery cannot revive a collapsed herd and leaves a stranded asset.**
  In the neglect probe the herd hit 0 head by day 10. Top-ups at day 15 still returned
  OK and credited 500 kg feed / 4000 L water to a **zero-head** herd, while
  `valueCents` stayed 48000 and health wandered 0.5 -> 0.61 -> 0 with no head. The dead
  herd remains in `state.livestock` with book value; NAV barely moved (26.41M -> 26.34M
  cents). There is no `DEAD_HERD` notice, no automatic removal, and no rejection code
  for topping up a herd with no animals. Recovery is therefore only real before the
  mortality line is crossed - which is correct biologically - but the stranded book
  value and silent no-op top-ups are misleading.
- **F-01 impact on recovery:** because cover days are inflated ~head-count x
  (`manage_livestock action=reserves`, 03-reserves.md), a rebuilt reserve reads as
  thousands of days, so the agent gets no quantitative signal that rebuilding worked
  until the reserve is literally near zero. Forage cover (`forageCoverDays`) is correctly
  scaled and is the only trustworthy cover number in the surface.
- **Score/health rebound is muted for layers:** condition is health-derived for the
  default layer herd, and the health lost in a shortfall (-2.5/day, livestock.ts:247)
  recovers only +0.25/day when fed, so rebound is slow; the persisted drifted score is
  overwritten next tick (02-scoring.md).

## Exact fixes

1. In `manageLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts`), guard
   `action==='feed'`, `action==='water'`, and depth top-ups with
   `if (herd.head <= 0) return { state, code: 'DEAD_HERD', data: { herdId } }`.
2. When a tick reduces a herd to 0 head (`livestock-tick.ts:979-992`), post a
   `DEAD_HERD` notice and either remove the herd from `state.livestock` (crediting any
   salvage to the ledger) or set `valueCents:0` so NAV does not carry a dead asset. Add a
   state invariant for `head===0 implies valueCents===0` in
   `src/farmbench/engine/state/invariants-livestock.ts`.
3. Apply F-01 so the reserves action reports a correct post-rebuild cover figure.
