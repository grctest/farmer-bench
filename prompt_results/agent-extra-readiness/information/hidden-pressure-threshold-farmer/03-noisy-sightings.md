# Stage 3 — Noisy sightings

## Contract

Sightings must be bounded noise and must not reveal the hidden draw.

## Implementation and live-caller chain

`wildlifeObservation` (`engine/wildlife.ts:227-259`) adds `(raw-0.5)*0.5*clampedNoise` with noise clamped to `[0.5,2]`, rounds to 0.01, clamps to `[0,1]`, and returns exact zeros when all hidden species are absent. `scout_wildlife` (`tools/registry/wildlife.ts:28-100`) charges the scouting fee and returns only `values`.

## Evidence

- **runtime-probed:** seed 1 observation `{deer:0,goose:0.19,crow:0.23,vole:0.21,rabbit:0}` differs from hidden pressure; no species equalled its hidden value.

## Verdict

**Works.** Noise is bounded and the hidden draw is omitted. No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
