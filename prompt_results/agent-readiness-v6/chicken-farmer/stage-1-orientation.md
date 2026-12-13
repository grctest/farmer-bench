# Stage 1 - Orientation

Question: can the agent discover the poultry seam, care-due reasons, housing limits and the
next enabling tool before buying birds?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Herd overview | `get_herd_status` | generated livestock tool | `src/farmbench/tools/registry/foundation.ts:137-170` | source-verified (registration) |
| Poultry seam read | `manage_poultry action=status` | batches, head, moltCount, photoperiod, shell, layMultiplier | `src/farmbench/tools/registry/poultry.ts:244-272` | source-verified |
| Care alerts | `poultryAlerts` | no coop, place, hatch due, molt, shell, light | `src/farmbench/engine/poultry.ts:901-997` | source-verified |
| Next actions | `poultryNextActions` | register/place/light/collect/sell with enabling tools | `src/farmbench/engine/poultry.ts:1056-1131` | source-verified |
| Observation | `get_observation` | `poultryNextActions` surfaced in opportunities | `src/farmbench/engine/observe.ts:3325`, `:3782`; `observe-views.ts:4430` | source-verified |
| Flock row | `get_observation` | `poultryFlockObservation` (registered, light, daysToMolt, moltRecovery) | `src/farmbench/engine/observe-alerts.ts:3678-3685` | source-verified |
| Profit lever | `get_profit_levers` | `poultry` opportunity requires an existing flock | `src/farmbench/engine/profit-opportunities.ts:170-173`, `:569-573` | source-verified |
| Housing limit | buy/place | species cap 1500 layer / 2500 broiler; structure capacity | `src/farmbench/engine/livestock-constants.ts:56-65`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:1660-1710` | source-verified |
| Pre-buy poultry alert | none | alerts iterate `state.livestock` only | `src/farmbench/engine/poultry.ts:915-927` | source-verified |

## What works

- `manage_poultry status` publishes every registered herd's batches with phase, eggs set,
  hatched, bird count, photoperiod, shell quality and a lay multiplier, plus the alert ids.
- Alerts and next actions name the concrete enabling tool (`create_housing`,
  `manage_poultry action=register|place|light`, `manage_livestock action=collect`), so an
  agent can chain actions without guessing.
- Housing caps are enforced at purchase and placement with explicit codes and, for the
  no-coop case, a `create_housing` hint from the engine.

## What is broken or missing

- **The reported lay multiplier is wrong for every flock.** `status` calls
  `layerLayMultiplier(batch)` without the clock (`registry/poultry.ts:265`); the age factor
  returns `1` when the clock is absent (`engine/poultry.ts:666-672`), so a juvenile or
  senescent flock reads as mature.
- **The "sell" next action names the wrong tool.** For stored eggs the action says
  `manage_livestock action=sell` (`engine/poultry.ts:1121-1129`), but that sells live
  animals; eggs are sold with `sell_product` (`tools/registry/markets.ts:900`) or a direct
  channel.
- **No pre-acquisition poultry read.** Alerts, next actions and the profit lever all
  require an existing poultry herd (`poultry.ts:915`; `profit-opportunities.ts:569-573`),
  so before buying the agent sees no poultry-specific orientation beyond generic
  livestock docs.

## Verdict for this stage

Partially functional: post-acquisition orientation is rich, but the status multiplier is
wrong, one enabling tool is wrong, and there is no pre-purchase poultry surface.

## Fixes

1. Pass the clock: `layerLayMultiplier(batch, state.clock)` in `manage_poultry status`.
2. Change the egg next action to `sell_product` (or `get_market_channels` when eggs exist).
3. Add a static poultry guide row to `get_profit_levers`/`get_observation` that does not
   require an existing flock (breeds, housing caps, start-up cash).

## Regression scenarios

- Positive: a seeded flock at day 1 reports the same multiplier as the tick actually applies.
- Negative: an unregistered flock still shows the register action, and an egg lot shows
  `sell_product` rather than `manage_livestock sell`.
