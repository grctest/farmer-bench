# Stages 1-2 — Stream isolation and hidden pressure

## Stage 1: does `RNG_STREAMS` isolate the `wildlife` draw by seed, day and field?

**Yes.** `'wildlife'` is a named stream in `RNG_STREAMS` (`core/rng.ts:7-89`, entry at line
72). `wildlifePressure` addresses draws with

`uniform(seed, 'wildlife', clock.day, rngPhaseCoordinate(clock.yearIndex, 'wildlife', 'field', field.id), index)`

(`engine/wildlife.ts#wildlifePressure`). `rngPhaseCoordinate`
(`core/rng.ts:106-...`) encodes year and stable entity identity, so the draw is a pure
function of seed, absolute day (phase carries year), field id and species index. The
observation noise uses a different phase (`'scout'`) and indices `20 + index`, so it cannot
consume the pressure draw. `uniform` is stateless BLAKE2b-keyed (`core/rng.ts:94-104`), so
replays are bit-identical and adding a draw cannot shift another stream.

## Stage 2: does `wildlifePressure` draw per-species pressure that never leaves the engine?

**The pressure value is never returned verbatim to the agent, but it does leave the engine
through derived values.**

- Per species, a uniform draw is multiplied by a seasonal band around `peakDay` and zeroed
  for non-host crops (`wildlifePressure`; `WILDLIFE_PROFILES`). It is not persisted in
  `FarmState` - it is recomputed from the seed each call.
- Agent-facing paths that consume it:
  - `wildlifeFieldFactor` (`engine/wildlife.ts`) uses it for harvest yield damage, and is
    called by `fieldPestQuality` (`engine/agronomy.ts:1693`) and by the
    `get_wildlife_status` tool (`tools/registry/wildlife.ts:200`), which returns it as
    `fieldDamageFactor`.
  - `installWildlifeControl` and `get_wildlife_status` fall back to it when no fresh
    observation exists (`engine/wildlife.ts#installWildlifeControl`;
    `tools/registry/wildlife.ts:186-192`).
- `wildlifeObservation` is the only intentionally published estimate, and it is noisy
  (`+ noise`, clamped to 0..1) and stored in `field.wildlife.observations`
  (`engine/wildlife.ts#recordWildlifeObservation`).

Because the damage factor is `1 - min(0.18, Σ pressure × damagePerAnimalDay × remaining)`
and the net-benefit numbers are linear in pressure, an agent can invert published numbers to
recover the hidden pressure sum. See W1/W2 in findings-and-fixes.md.

**Runtime not re-probed.**
