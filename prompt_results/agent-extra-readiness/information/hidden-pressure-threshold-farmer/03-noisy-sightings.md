# Stage 3 — Noisy sightings

Question: does `wildlifeObservation` add bounded noise without publishing the hidden draw?

## What works

- `src/farmbench/engine/wildlife.ts#wildlifeObservation` draws its own noise on the `scout` coordinate, clamps the noise multiplier to 0.5–2, keeps an all-zero truth exactly zero (so no animal is invented), and returns only the noisy values (source-verified, lines 232–260). It never returns `truth`.
- `recordWildlifeObservation` persists the noisy values with a bounded age; `freshWildlifeObservation` filters by `WILDLIFE_OBSERVATION_MAX_AGE_DAYS` (30) and `observedWildlifePressureStatus` publishes confidence and a stale flag, not the draw (lines 540–625).
- `scout_wildlife` (`src/farmbench/tools/registry/wildlife.ts`) charges the scouting fee for a recorded observation and returns `values` (noisy), the damage-model activation flag and the enabling tool.

## What is broken or missing

- `scout_wildlife` hardcodes `noiseMultiplier = 1` and charges no owner hours, unlike other scouting paths (`scoutingOwnerHours`); minor (F3).
- Noise is multiplicative around each species value, so a zero-pressure species always reads zero - an agent knows absence exactly - which is the documented contract, not a leak of a nonzero draw.

## Evidence

- Source-verified: `wildlife.ts` lines 232–260, 540–625; `tools/registry/wildlife.ts` lines 28–120.
