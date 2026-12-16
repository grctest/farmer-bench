# Stage 2 — Event rolling

**Question:** does `createEventSystem` actually roll a seeded `price_spike` in a
default `--seed 1` run?

## What the source shows

- `src/farmbench/engine/events.ts#createEventSystem` is a registered tick system
  in the standard set. For each catalog event it converts the annual probability
  to a per-tick probability
  `1 - (1 - annualProbability) ** (1 / TICKS_PER_CROP_YEAR)`, applies the
  difficulty shock multiplier, and draws
  `uniform(seed, 'events', day, rngPhaseCoordinate(yearIndex, phase, 'event', id), 0)`.
- `src/farmbench/catalog/data/events/events.json` gives `price_spike`
  `annual_probability: 0.2`, `duration_ticks: 4`, `severity: "low"`,
  `affected_systems: ["markets"]`. At seed 1 the draws are deterministic, so a
  spike either occurs on fixed days or not; with p=0.2/year it is frequently
  absent in a single season.
- `src/farmbench/engine/events.ts#isEventActive` gates effects on the inclusive
  start tick and exclusive expiry tick.

## Verdict

**Works with a reachability caveat.** The spike is rollable in a default run, but
20%/year means it is not guaranteed for seed 1. An agent cannot rely on it; the
lens is only tradable in seasons where the seed actually produces it.

## Evidence

Source-verified: `engine/events.ts#createEventSystem`, `#isEventActive`;
`catalog/data/events/events.json` (`price_spike`).
