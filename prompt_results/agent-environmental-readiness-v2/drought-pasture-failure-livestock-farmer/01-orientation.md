# Stage 1 - Orientation

Does the agent see the drought coming - event status, water demand, pasture
state and reserve cover?

## What works

- The farm observation projects `droughtSeverity` when drought is active and
  `droughtForageFactor` from `droughtActiveForState` (event **or** climate
  regime) in the herd block (`observe-views.ts:3665-3666, 3694-3695,
  3806`), and the field water service block publishes drought severity
  (`observe-alerts.ts:3270-3423`).
- Climate regime and history are readable through `get_climate`
  (`lat.md/weather.md#Climate regimes`), and the event list is in the
  observation.
- `get_herd_status` publishes herd health, reserve and drought-adjacent
  fields (`foundation.ts#herdStatus`), and `get_observation` publishes the
  alerts and the reserve/nutrition block.

## What is broken or missing

1. **`get_herd_status` uses regime-only drought.** `foundation.ts:673-675`
   computes `droughtForageFactor(state.climate?.regime?.kind === 'drought')`,
   while the Night pass uses `droughtActiveForState` (event or regime,
   `livestock.ts:377`). During an active `drought` event under a non-drought
   regime the status says factor 1 while the herd runs at 0.1. Severity:
   Medium.
2. **Regime drought publishes zero severity.** `droughtSeverityForState`
   (`water-rights.ts:310-319`) reads only the `drought` event, so a
   regime-driven drought shows `droughtSeverity: 0` and does not discount well
   capacity, while it does raise herd water need and cut pasture. Severity:
   Low.
3. **The water-demand multiplier is not in any readout.** Neither the herd
   status nor the reserve report publishes `waterNeedPerHead` or the 1.5x
   drought factor (see stage 3).

## Fixes

- Replace the regime check in `herdStatus` with
  `droughtActiveForState(state, state.clock)`.
- Give the regime a published severity (or report `severityBasis: 'regime'`)
  and feed it to the same well-capacity discount.
- Publish `waterNeedPerHead` and `droughtWaterMultiplier` next to reserve days.
