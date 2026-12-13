# Stage 2 - Pressure

Stage question: does `potatoBlightPressure` derive pressure from seeded mild wet days and rotation memory?

## What works

- It is seeded and deterministic: inputs are the day's field weather (`tMinC`, `tMaxC`, `precipMm`), the stand stage and the count of prior potato seasons, all from state (`src/farmbench/engine/crop-quality.ts:63-102`; call site `src/farmbench/engine/agronomy.ts:1511-1522`).
- The temperature response is a real mild-weather envelope: zero outside 10-30 C mean, ramping to 1 between 15 and 25 C (`src/farmbench/engine/crop-quality.ts:73-85`).
- Canopy susceptibility is stage-weighted (flowering 1.0, grain fill 0.9, vegetative 0.65, mature 0.45, planted/failed 0) (`src/farmbench/engine/crop-quality.ts:86-96`).
- Rotation memory exists: each prior potato record in the retained history adds 0.08, capped at 0.25 (`src/farmbench/engine/crop-quality.ts:93-96`; history count `src/farmbench/engine/agronomy.ts:1519-1521`).
- Drought suppresses the moisture input (precipitation is zeroed under an active drought at the call site) (`src/farmbench/engine/agronomy.ts:1516`).
- The result is bounded to 0..1 and persisted on the field at Night (`src/farmbench/engine/agronomy.ts:1542`).

## What is broken or missing for an AI agent

- **Wet canopy is approximated by rain only** (PB-2). Moisture is `min(1, precipMm/4)`; a humid, foggy or dew-heavy day with no rain scores zero, even though leaf-wetness hours are computed in the same agronomy tick and are the canonical driver of the `potato_late_blight` pest profile (`leafWetnessThresholdHours: 10`, `src/farmbench/engine/pests.ts:422-436`). The pressure block (`src/farmbench/engine/agronomy.ts:1511-1522`) runs before `cropWeatherStress` (`1582-1644`), so a fix must reorder the computation or thread the settled leaf-wetness value into it. Mild wet-canopy days are the lens, so this is the central under-model.
- **No accumulation.** The persisted value is overwritten each Night with the current day's snapshot (`src/farmbench/engine/agronomy.ts:1542`), so a week of wet days does not compound; a single dry day resets the pressure to its rotation floor.
- **Rotation ignores years since the last potato season** (PB-6). Any potato record in the retained four-year history weighs 0.08, so potato four seasons ago equals potato last season, and the term saturates at three records. `rotationPathogenPressure` elsewhere uses years-since and the published interval (`src/farmbench/engine/crop-quality.ts:1685-1712`), so the two rotation models disagree.
- **A second blight authority exists.** The pest profile `potato_late_blight` uses degree days and leaf wetness (`src/farmbench/engine/pests.ts:422-436`), and its pressure is what pest alerts read, while the quality chain reads this helper. The two can disagree and neither is labelled as the settlement authority.

## Verdict

The derivation is seeded, state-derived and stage/rotation aware, but it models wet canopy as rain only, has no memory across days, and its rotation term is years-blind.
