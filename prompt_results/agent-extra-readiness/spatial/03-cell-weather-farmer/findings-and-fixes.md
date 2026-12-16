# Findings and fixes — cell weather

Verdict **READY-WITH-GAPS**: the per-cell weather path is live, deterministic and priced into
water, thermal and spray state; observability and two seams are incomplete.

## F1 [Medium] `cellWeatherInputs` has an unused override that discards per-cell weather

- **Where:** `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs` (:321-344) returns `standard` values verbatim when the optional `standard` argument is supplied; the live tick (`grid-tick.ts:963`) passes only four arguments.
- **Why:** a published helper can silently bypass the per-cell delta that this audit is about.
- **Fix:** remove the parameter or rename it and refuse it under `realism_v1`.
- **Evidence:** source-verified.

## F2 [Medium] Grid weather outcomes are not agent-readable

- **Where:** `GridDayCloseReceipt`/`GridFieldStats` (`qDayByZone`, `nutrientQByZone`, `burn`) in `grid-tick.ts:1280-1445` have no tool/observation reader; only `GRID_LOD_DOWNGRADE` reaches the briefing.
- **Why:** the agent can see a downgrade notice but not the per-cell effect on quality, so it cannot act on it.
- **Fix:** publish a bounded receipt block in the zone/field status tools.
- **Evidence:** source-verified.

## F3 [Low] Live hail probability is collapsed to 0/1

- **Where:** `grid-tick.ts:886-893` passes `input.hailActive ? 1 : 0` to `hailSwathForDay`.
- **Why:** the seeded probability roll is inert in the live path; geometry only varies when hail is already active.
- **Fix:** pass the field's actual hail probability.
- **Evidence:** source-verified.

## F4 [Low] Swath is an infinite column band

- **Where:** `weather-field.ts#cellDelta` (:275-284) uses only `columnFraction`.
- **Why:** no along-row extent, so a "swath" spans the whole field height.
- **Fix:** bound the band in both axes (rotated rectangle from wind direction).
- **Evidence:** source-verified.

## F5 [Low] Temperature delta shifts level, never range

- **Where:** `cellWeatherInputs` (:339-343) adds the same `tempDeltaC` to tMin and tMax.
- **Why:** microclimate cannot widen or narrow the diurnal range, so frost/heat stress only shifts together.
- **Fix:** separate min/max offsets.
- **Evidence:** source-verified.

## F6 [Low] Drift loss is one-sided

- **Where:** `driftExposure01` consumers are exactly `grid-tick.ts:1093,1131` (deposit reduction).
- **Why:** nothing downwind gains the lost product.
- **Fix:** deposit the drift fraction on the downwind neighbour or document the loss.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `cellDelta` is pure and seeded by `(seed, day, chunk, cell)` (`weather-field.ts:200-320`; stateless `core/rng.ts#uniform`).
- **source-verified** the live tick writes the delta into moisture, GDD and the running-day channels (`grid-tick.ts:948-1168`).
- **source-verified** the hail swath debits physical quality (`grid-tick.ts:1098-1102`).
- **source-verified** drift exposure is consumed by both spray-deposit paths (`grid-tick.ts:1093,1131`).
