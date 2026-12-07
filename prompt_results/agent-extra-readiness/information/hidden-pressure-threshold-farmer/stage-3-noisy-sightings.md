# Stage 3 - Noisy sightings

Does `wildlifeObservation` add bounded noise without publishing the hidden draw?

**Verdict: Fully functional for the value shape, with a noise-control limitation.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `scout_wildlife` (`src/farmbench/tools/registry/wildlife.ts:31-108`) |
| Reachable | yes | `phase: 'M/A/E'` |
| Executed | yes | `wildlifeObservation(field, clock, seed, noiseMultiplier)` (`:59-64`) |
| Effective | yes | noise clamped 0.5-2, values clamped 0..1 (`src/farmbench/engine/wildlife.ts:253-269`) |
| Observable | yes | returned `values` (`tools/registry/wildlife.ts:100`) |
| Settled/durable | yes | bounded observation record (`wildlife.ts:752-805`) |
| Repeatable | yes | seeded |

## Trace

- All-zero truth stays exactly zero (no invented animals) (`wildlife.ts:244-246`).
- Noise: `(raw - 0.5) * 0.5 * clampedNoise`, then clamp `[0,1]` and round (`wildlife.ts:263-268`).
- The tool hardcodes `noiseMultiplier = 1` (`tools/registry/wildlife.ts:46`) and echoes a caller value as ignored (`:103-105`).
- Sensor/subscription noise reduction, which `scout_field_visit` applies (`src/farmbench/tools/registry/info-economy.ts:642-660`), is not applied here.
- Docs: `lat.md/precision-agronomy.md:79`, `:81`.
- Evidence class: source-verified.

## What is limited

Sightings are noisy but sensor hardware cannot sharpen them (HP-3). No hidden value is returned by this path.
