# Stage 2 - Drought declaration

`createLivestockSystem`, the `isEventActive` drought flag and event wiring.

## What works

- `droughtActiveForState` (`events.ts:473-482`) is the single predicate:
  `isEventActive(state.events, 'drought', ticks) || climate.regime.kind === 'drought'`.
- `createLivestockSystem` calls it once per Night tick (`livestock.ts:377`) and
  threads the boolean into paddock regrowth (`advancePaddocksNight`,
  `livestock.ts:427-437`), field pasture growth
  (`droughtForageFactor(drought)`, `livestock.ts:446-462`), and the herd tick
  (`livestock-tick.ts:741, 1505`).
- The `drought` catalog event exists with a real annual probability (0.10,
  `lat.md/weather.md#Seed and rate authority`) and is armed by the event
  system.
- The same predicate is consumed by agronomy ET (`agronomy.ts:1249`) and care
  (`care.ts:641`), so one declaration drives several systems.

## What is broken or missing

1. **`severe_drought` is a catalog event with no mechanics.** `events.json:311`
   defines it, and `calibrated-weather.ts:343` holds it only as metadata; no
   engine check admits the id. `droughtActiveForState` matches only `drought`,
   and `droughtSeverityForState` only the `drought` event
   (`water-rights.ts:310-319`). An agent that reacts to a "severe drought"
   notice sees no pasture, water or aid consequence. Severity: Medium.
2. **The declaration is not forecast.** The event is known only once active;
   there is no outlook that couples the climate regime's next-year draw to the
   drought flag, so the agent cannot prepare before the event starts (the
   weather forecast is 7 days).
3. **Two drought authorities for one word.** `droughtActiveForState` includes
   the regime; `droughtSeverityForState` does not, so "drought active" and
   "drought severity" can disagree (stage 1).

## Fixes

- One drought-family id helper used by every check (cover `drought` and
  `severe_drought`), or rename the catalog id to `drought`.
- Publish a bounded drought outlook from the climate regime and the event
  probability, with an enabling tool for herd-water and aid preparation.
- Make severity resolve from the same authority as the active flag (regime
  severity or an explicit basis marker).
