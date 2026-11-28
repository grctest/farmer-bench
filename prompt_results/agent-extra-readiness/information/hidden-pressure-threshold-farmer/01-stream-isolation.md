# Stage 1 — Stream isolation

## Contract

Every stochastic path is seed-addressed through isolated streams (`lat.md/design-decisions.md#Determinism first`).

## Implementation and live-caller chain

`core/rng.ts:7-88` lists `wildlife` at `:72`; `uniform(seed, stream, day, phase, index)` (`:98-106`) hashes seed+stream+day+phase+index. `wildlifePressure` builds its phase with `rngPhaseCoordinate(yearIndex, 'wildlife', 'field', field.id)` (`engine/wildlife.ts:203-216`); `wildlifeObservation` uses `'scout'` (`:240-251`).

## Evidence

- **source-verified:** stream list, phase coordinates and both draw sites.
- **committed-artifact:** `lat.md/design-decisions.md#Determinism first`.

## Verdict

**Works.** The wildlife draw is isolated from weather/markets/other streams and addressed by seed, day and field. No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
