# 02 — Seasonal risk

Stage 2: `predationRisk`, `PREDATOR_PROFILES` and the seeded seasonal bands.

## What exists and works

- **Profiles.** `PREDATOR_PROFILES` (`src/farmbench/engine/predation.ts`) sets four predators with a peak day, spread, per-night kill and injury probability:

| Predator | Peak day | Spread | killP | injuryP | Protected |
|---|---|---|---|---|---|
| fox | 90 | 100 | 0.012 | 0.008 | no |
| coyote | 170 | 90 | 0.018 | 0.012 | no |
| feral_dog | 180 | 150 | 0.02 | 0.015 | no |
| raptor | 200 | 120 | 0.009 | 0.005 | yes |

- **Seasonal curve.** `predationRisk` computes `season = 0.2 + 0.8 * max(0, 1 - |day - peak|/spread)` per predator, multiplies by `killP * (0.7 + 0.6*draw)`, takes the highest predator, then applies control/guardian reduction, carcass attractance and bedding hygiene and caps at `0.2` (`src/farmbench/engine/predation.ts#predationRisk`). The 0.2 floor means off-season risk never reaches zero.
- **Bands.** `predationRiskBand` labels the nightly percent: `high` at `>= 2`, `medium` at `>= 1`, else `low` (`PREDATION_RISK_BAND_MEDIUM_PCT`/`HIGH_PCT`).
- **Seasonality is real.** Probe P2 over days 1–365 (seed 1, no controls): minimum 0.3% at day 338, fox 1.4% at day 90, feral_dog 2.5% at day 177. Band distribution: 160 low, 174 medium, 31 high. `lat.md/livestock-systems.md#Predation and barn hygiene` documents the same profiles and bands.

## What is broken or missing

1. **The risk read does not use the same clock coordinate as the Night draw.** (Medium)
   - `predationRisk` folds `clock.phase` into the draw coordinate (`rngPhaseCoordinate(clock.yearIndex, clock.phase, 'predation', ...)`, line 388) and the draw uses `clock.day` (line 394).
   - The Night pass runs inside the tick that crosses night → morning: `runTick` advances the clock first and passes the pre-advance clock as `completedClock`; `createLaborSystem` calls `runNightDomainPasses` when the *completed* phase is night, and `advancePredationNight` reads the **post-advance** `state.clock` (morning of the next day). So the observation/risk tool read during the day uses a different phase coordinate than the draw that settles that night.
   - Probe P6: 76 of 365 days have a different band between what the agent reads (morning, day N) and the band the Night pass actually uses (morning, day N+1). Example day 48: read `fox 1.17% medium` vs actual `feral_dog 0.9% low`; day 90 morning read `fox 1.403%`, night-authority `feral_dog 1.183%`.
   - **Fix:** pin the seasonal draw to one coordinate independent of the read phase, e.g. `rngPhaseCoordinate(clock.yearIndex, 'night', 'predation', ...)` and a single day argument, and make the Night pass use the same day the observation predicts. Add a regression test asserting `predationRisk` read at the day equals the probability used by the next `advancePredationNight`.

2. **`predationRisk` ignores housing / night shelter.** (High — see 04-housing-hygiene)
   - Probe P2 day 90: `housing: 'range'` → 1.403%, `housing: 'confined'` → 1.403% (identical). `predationRisk` never reads `herd.housing` or `herd.shelterKind`.
   - The published `HOUSING_GUIDE_MATRIX.predationTakeSharePerNight` (0 for confinement) is never consumed by any code (`rg` shows only the declaration), and `lat.md/community-welfare.md` tells the agent confinement has "no predation".

3. **`predationRiskBand` is not a single authority.** `get_herd_status` derives a same-named band from event counts (`foundation.ts` ~723), contradicting the observation band (see 01-orientation).

4. **`daysToPeak` is negative after the peak** (`predation.ts` line ~681; probe P7: −120 at day 300).

5. **No `predationRisk` publish of the seasonal `peakDay`/band for an unregistered herd**, so a naive agent never sees the risk in the first place.

## Evidence

- `source-verified`: `PREDATOR_PROFILES`, `predationRisk`, `predationRiskBand`, `predationRiskView` in `src/farmbench/engine/predation.ts`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (line 571).
- `runtime-probed`: P2 (season curve + housing equality), P6 (76 band mismatches), P7 (negative `daysToPeak`), P10 (band contradiction).
