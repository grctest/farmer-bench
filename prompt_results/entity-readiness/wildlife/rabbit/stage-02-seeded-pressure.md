# Stage 2 - Seeded seasonal pressure

Question: is rabbit pressure seeded on the `wildlife` stream, seasonal and reproducible?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | `wildlife` stream | `src/farmbench/core/rng.ts:72`; `src/farmbench/engine/wildlife.ts:223` | source-verified | pass |
| Executed | keyed by year/day/field/species | `src/farmbench/core/rng.ts:107-120`; `wildlife.ts:210-215,217-223` | source-verified | pass |
| Effective | non-host crops zero | `wildlife.ts:219-222` | source-verified | pass |
| Effective | triangular band around day 60 | `wildlife.ts:224-228` | source-verified | pass |
| Effective | no baseline | `wildlife.ts:225-227` | source-verified | pass |
| Effective | damage gated by run-day window | `wildlife.ts:488-500` | source-verified | pass |
| Observable | bounded noisy estimate | `wildlife.ts:234-271` | source-verified | pass |

## Trace

Rabbit pressure = `round(raw x max(0, 1 - |day-60|/110) x 100)/100` on host crops. The band is positive days 0-169 while the vulnerable window is 0-90: 79 days of visible pressure after damage stops (WLD-rabbit-M2). The draw is per field and per year and replays exactly for a fixed seed. Prompt formula drift is WLD-rabbit-L4.

## Verdict

Seeded pressure: **fully functional**; band/window mismatch is WLD-rabbit-M2.
