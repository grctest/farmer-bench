# Stage 2 - Seeded seasonal pressure

Question: is goose pressure seeded on the dedicated `wildlife` stream, seasonal, host-crop-gated and reproducible for a fixed seed?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | pressure draws on the `wildlife` stream | `src/farmbench/core/rng.ts:72` (`RNG_STREAMS`), `src/farmbench/engine/wildlife.ts:223` (`uniform(seed,'wildlife',clock.day,phase,index)`) | source-verified | pass |
| Executed | draw is addressed by year, day, field and species index | `src/farmbench/core/rng.ts:107-120` (`rngPhaseCoordinate`), `wildlife.ts:210-215,217-223` | source-verified | pass |
| Effective | non-host crops get exactly zero | `src/farmbench/engine/wildlife.ts:219-222` | source-verified | pass |
| Effective | seasonal band is triangular around peak day 120 | `src/farmbench/engine/wildlife.ts:224-228` (`Math.max(0, 1 - distance / profile.spreadDays)`, rounded 2 dp) | source-verified | pass |
| Effective | no out-of-season baseline | `src/farmbench/engine/wildlife.ts:225-227` (comment and pure triangular band) | source-verified | pass |
| Effective | damage is gated by the same run-day coordinate | `src/farmbench/engine/wildlife.ts:488-500` (`wildlifeVulnerableOnDay`) | source-verified | pass |
| Observable | observation adds bounded noise and never invents an absent animal | `src/farmbench/engine/wildlife.ts:234-271` (`wildlifeObservation`) | source-verified | pass |

## Trace

For goose on corn/soybean/wheat, pressure is `round(raw x max(0, 1 - |day-120|/90) x 100)/100` with `raw` a uniform draw keyed by `(seed, 'wildlife', day, phase(JSON[yearIndex,'wildlife','field',fieldId]), speciesIndex)`. The band is positive on run days 31-209 and zero elsewhere; the draw is per field, so two fields do not share pressure. Because the phase coordinate includes `yearIndex`, a second season gets a different draw for the same day/field, while a replay of the same seed reproduces bit-identically. `wildlifeVulnerableOnDay` additionally requires a planted stand (`daysPlantedFor >= 0`) and the species' 0-150 window.

The prompt describes `0.25 + 0.75 x max(0, 1 - |day-120|/90)`. That formula is not in source: the source has no 0.25 floor, which the code comment (`:225-227`) says is deliberate so a non-season species is genuinely absent. Recorded as WLD-goose-L4 (prompt premise drift), not a source defect.

## Verdict

Seeded pressure: **fully functional** for reproducibility and seasonality. One gap remains across stages 2/4: the band is positive for 59 days (151-209) after the damage window closes (WLD-goose-M3).
