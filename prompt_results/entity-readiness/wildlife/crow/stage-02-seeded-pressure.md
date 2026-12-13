# Stage 2 - Seeded seasonal pressure

Question: is crow pressure seeded on the `wildlife` stream, seasonal and reproducible, with no out-of-season baseline?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | `wildlife` stream | `src/farmbench/core/rng.ts:72`; `src/farmbench/engine/wildlife.ts:223` | source-verified | pass |
| Executed | keyed by year/day/field/species | `src/farmbench/core/rng.ts:107-120`; `wildlife.ts:210-215,217-223` | source-verified | pass |
| Effective | non-host crops zero | `wildlife.ts:219-222` | source-verified | pass |
| Effective | triangular band around day 200 | `wildlife.ts:224-228` | source-verified | pass |
| Effective | no 0.25 baseline | `wildlife.ts:225-227` | source-verified | pass |
| Effective | damage gated by run-day window | `wildlife.ts:488-500` | source-verified | pass |
| Observable | bounded noisy estimate | `wildlife.ts:234-271` | source-verified | pass |

## Trace

For crow on corn/soybean/sunflower, pressure = `round(raw x max(0, 1 - |day-200|/100) x 100)/100`. The band is positive on days 101-299; the vulnerable window is 40-260. The draw is per field and per year (yearIndex is in the phase coordinate), so a fixed seed replays exactly and a second season gets fresh draws. The prompt's `0.25 + 0.75 x` formula is not in source (WLD-crow-L4).

## Verdict

Seeded pressure: **fully functional**; the band/window mismatch is WLD-crow-M2.
