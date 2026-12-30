# Stage 1 — Stream isolation

## Contract from the docs

- `lat.md/design-decisions.md#Determinism first`: "Every stochastic path is
  seed-addressed… `RNG_STREAMS` isolates domains, and `uniform` draws by seed,
  stream, day, phase, and index."
- `lat.md/precision-agronomy.md#Vertebrate pests`: `wildlifePressure` draws
  per-species pressure "from the dedicated `wildlife` stream in
  `RNG_STREAMS`, addressed by seed, day and field, with no out-of-season
  baseline."

## Code path verified (live-caller chain)

`wildlifePressure` (`src/farmbench/engine/wildlife.ts:239`)
→ `rngPhaseCoordinate(clock.yearIndex, 'wildlife', 'field', field.id)`
(`src/farmbench/engine/wildlife.ts:244`)
→ `uniform(seed, 'wildlife', clock.day, phase, index)`
(`src/farmbench/engine/wildlife.ts:258`),
where `index` is the position in `WILDLIFE_IDS`
(`deer, goose, crow, vole, rabbit`).

`wildlifeObservation` uses the same `wildlife` stream with a **different**
phase coordinate (`'scout'`) and `20 + index`, so sighting noise cannot collide
with the hidden pressure draw (`src/farmbench/engine/wildlife.ts:289-307`).

`'wildlife'` is registered once in `RNG_STREAMS`
(`src/farmbench/core/rng.ts:74`). No other engine module draws from that stream
(`rg "'wildlife'" src/` finds `rng.ts` + `engine/wildlife.ts` only).

## What works (seed 1 evidence, `probes/probe-01-stream-isolation.seed1.out`)

- `RNG_STREAMS` has 79 names, all distinct, with exactly one `'wildlife'`
  entry (`wildlifeIndex: 65`), separated from `advice` (13) and
  `agronomy.pest` (3).
- Seed 1, corn stand, F-001:
  - day 110 = `{deer:0.22, goose:0.22, crow:0.06, vole:0.22, rabbit:0}`,
  - day 120 = `{deer:0.37, goose:0.93, crow:0.05, vole:0.05, rabbit:0}`.
- Replay is identical (`replayEqualsFirst: true`); a different seed, the next
  `yearIndex`, and a different field id all diverge (`false`, `false`,
  `false`) because seed, year and field are part of the draw coordinate.
- Conversely, draws at the same coordinate on other streams
  (`advice`, `weather`) and on the `'scout'` phase are unrelated
  (`streamSeparation` all `true`).

## What is broken or missing

Nothing in this stage. The draw is correctly isolated and seed-addressed.

## Fixes

None required.
