# Deer - stage 01: identity/profile and seeded seasonal pressure

Covers section-3 stages 1 and 2. Evidence setup: seed `42`, current ruleset, "standard diversified farm", horizon 365; runtime not re-probed.

## Identity and profile (stage 1)

- `WILDLIFE_PROFILES.deer` = `{ peakDay: 210, spreadDays: 150, vulnerableFromDay: 0, vulnerableToDay: 365, damagePerAnimalDay: 0.045, crops: [corn, soybean, alfalfa, wheat] }`
  (`src/farmbench/engine/wildlife.ts:35`). Matches the prompt's deer figures.
- `MAX_WILDLIFE_DAMAGE_SHARE` is **0.18**, not the prompt's 0.4 (`src/farmbench/engine/wildlife.ts:154`). The
  prompt premise is stale; `lat.md/precision-agronomy.md:81` also documents 0.18.
- `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100_000` (`wildlife.ts:157`) matches the prompt.
- Observation caps: `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12` (`wildlife.ts:142`) and
  `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30` (`wildlife.ts:148`), enforced in `recordWildlifeObservation`
  (`wildlife.ts:769-776`) and `freshWildlifeObservation` (`wildlife.ts:535`).
- Controls targeting deer: `deer_fence` (5200 c/acre, efficacy 0.78, 365 d, habituation 0) and `repellent`
  (900 c/acre, 0.38, 30 d, habituation 0.009) (`wildlife.ts:96-123`).

## Seeded seasonal pressure (stage 2)

`wildlifePressure` (`wildlife.ts:204`) draws `uniform(seed,'wildlife',clock.day,phase,index)` on the dedicated
`wildlife` stream and multiplies by the triangular band
`seasonal = max(0, 1 - |day - peakDay|/spreadDays)` (`wildlife.ts:223-228`), rounded to 2 dp. There is **no
`0.25 + 0.75x` baseline** (the prompt formula and caveat WLD-deer-02 are stale). For deer the non-zero band is
days 60-360. Non-host crops return 0 (`wildlife.ts:219-222`). Reproducible for a fixed seed because the draw is
addressed by seed/day/field-phase/species index.

## Evidence matrix

| Stage | Public tool/action | Exact schema | Availability | Handler | Engine mutation | Scheduler/Night | Persisted state | Observation/alert | Ledger/NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 identity | (engine constant) | n/a | always loaded | n/a | none | n/a | field seam only | catalogue in observation | none | `wildlife.ts:34-157` | source-verified |
| 1 obs caps | `scout_wildlife` | fallback `fieldId`,`field_id`,`noiseMultiplier` | M/A/E | `registry/wildlife.ts:37` | appends ≤12 records | tick persistence | `WildlifeObservationRecord[]` | 30-day stale label | scouting fee | `wildlife.ts:142-148`,`769-776` | source-verified |
| 2 pressure | (engine, called by tools) | n/a | host crop + planted | `wildlifePressure` | none (pure) | agronomy tick reads it | not persisted (recomputed) | via scout values | none | `wildlife.ts:204-231` | source-verified |

## Verdict

Stage 1: **fully functional** (profile present; prompt's 0.4 cap is stale documentation, not a source defect).
Stage 2: **fully functional** (seeded, seasonal, reproducible; prompt formula stale).
