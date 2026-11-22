# Stage 4 — Hail exposure

The persona expects one field's hail-risk multiplier to change damage from the same swath. The swath math is genuinely live, but its differentiating inputs are discarded: the multiplier is never sourced, regional intensity is hardcoded, a 0.35 floor damages fields outside the band, and a young-stand kill fires on a global event flag for every field alike.

## What works

- `hailSwathIntensity` (`weather.ts:740-778`) builds a wind-oriented seeded band from `fieldLocationFromId` (`:720-732`) and the day's `windDirectionDeg`, returning 0–1; fields outside the band get 0. `hailDamageForField` (`weather.ts:781-790`) clamps regional/swath to [0, 1] and multiplies by `hailRiskMultiplier` (default 1).
- The quality path is wired: `createAgronomySystem` calls `hailDamageForField({ regionalIntensity: 1, swathIntensity: Math.max(0.35, hailSwathIntensity({...})) })` and folds `1 - 0.5 * result` into `physicalQuality` (`agronomy.ts:1002-1017`). That quality reaches `cumulativeQuality` → `biologicalYield` at harvest (`crop-completion.ts:786-789`). [[lat.md/crops#Yield and harvest]]
- Hail-killed young stands get `killCause:'hail'` and `stage:'failed'` (`agronomy.ts:1064-1071,1109-1115`) and can be replanted through `plant_field replant:true` (see sibling audit and [[lat.md/crops#Planting timing and weather losses]]).
- The per-cell swath stack is not wholly dead: `hailSwathForDay` and `cellDelta` are imported and called by the grid tick (`spatial/grid-tick.ts:98,401,421`) for `realism_v1` fields with zones and a grid reference.

## What is broken or missing for an AI agent

- **`hailRiskMultiplier` is never supplied.** It is declared in `FieldWeatherProfile` (`weather.ts:338`) and consumed by `hailDamageForField` (`:784,788`), but no caller passes it; the agronomy call (`agronomy.ts:1005-1016`) supplies only `regionalIntensity` and `swathIntensity`. A sheltered field (multiplier 0) and an exposed ridge (multiplier 2) receive identical damage.
- **The swath is flattened.** `regionalIntensity` is hardcoded to `1` (`agronomy.ts:1006`) instead of being derived from the active hail event's severity, and `Math.max(0.35, ...)` (`:1007-1008`) means even a field whose geometry returns 0 is charged 0.35 intensity → a ≥17.5 % quality haircut on every hail-active day. The seeded band changes only the depth of a haircut everyone pays.
- **The kill gate is binary on a global flag.** `hailActive = isEventActive(state.events, 'hail', ...)` (`agronomy.ts:784-788`); every emergence/vegetative stand dies when it is true, with no per-field intensity test (`:1064-1071`). Swath position cannot decide which field must be replanted. [[lat.md/weather#Field weather]]
- **Dead and duplicate geometry.** `weather.ts:771` `if (perpendicular > width) return 0;` is unreachable after the `width / 2` guard at `:770`; `yield.ts:313` `hailDamageFactor` has no caller anywhere in the tree; `cellWeatherInputs` (`weather-field.ts:141-156`) has no caller and its arithmetic is inlined in `spatial/grid-tick.ts:431-433`; the cell path is disabled on standard runs (`grid-tick.ts:209-214,670`).
- **No perception.** `FieldObservation` (`observe.ts:173-190`) and `get_field_status` (`observability.ts:158-190`) expose no swath position, field exposure or realized hail damage, and no alert source in `buildObservation` (`:935-969`) reports a strike.

## How to fix

- Source `hailRiskMultiplier` from `field.microclimate` and pass it into `hailDamageForField` (`agronomy.ts:1005-1016`); derive `regionalIntensity` from the hail event's severity instead of `1`.
- Remove the `0.35` floor and gate the young-stand kill on a per-field `damage >= threshold` computed once from `hailSwathIntensity` × field location × multiplier, so a sheltered field survives a strike that kills an exposed one.
- Delete the dead `weather.ts:771` branch and either wire `yield.ts#hailDamageFactor` into the settlement fold or delete it; have `grid-tick.ts:431-433` call `cellWeatherInputs` rather than duplicating it.
- Add `hailSwathIntensity`, `hailExposureMultiplier` and `hailQualityLossPct` to the field observation and a `hailAlerts()` source naming `scout_field` / `plant_field replant:true`. Add a seeded two-field counterfactual with identical regional weather and multipliers 0 vs 2 asserting different quality/loss and different replant needs.

## Evidence

Source-verified: `weather.ts:338,740-790`; `agronomy.ts:784-788,1002-1017,1064-1071,1109-1115`; `crop-completion.ts:786-789`; `yield.ts:313` (no callers); `spatial/weather-field.ts:141-156`; `spatial/grid-tick.ts:98,209-214,401,421,431-433,670`; `observe.ts:173-190,935-969`; `observability.ts:158-190`. Runtime probes unavailable (EIO); see folder README.
