# Goose - stage 01: identity/profile and seeded seasonal pressure

Covers section-3 stages 1 and 2. Evidence setup: seed `42`, current ruleset, "standard diversified farm", horizon 365; runtime not re-probed.

## Identity and profile (stage 1)

- `WILDLIFE_PROFILES.goose` = `{ peakDay: 120, spreadDays: 90, vulnerableFromDay: 0, vulnerableToDay: 150, damagePerAnimalDay: 0.03, crops: [corn, soybean, wheat] }` (`src/farmbench/engine/wildlife.ts:45-54`). Peak/spread/damage match the prompt; the prompt's "active days 0-45" is stale (source window 0-150, seasonal band 30-210).
- `MAX_WILDLIFE_DAMAGE_SHARE` is **0.18**, not the prompt's 0.4 (`wildlife.ts:154`); `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100_000` (`wildlife.ts:157`).
- Observation caps: 12 per field (`wildlife.ts:142`), 30-day staleness (`wildlife.ts:148`), enforced at `wildlife.ts:535`, `769-776`.
- Controls targeting goose: `bird_netting` (3400 c/acre, 0.7, 120 d, habituation 0.0005) and `repellent` (900 c/acre, 0.38, 30 d, 0.009) (`wildlife.ts:106-123`).

## Seeded seasonal pressure (stage 2)

`wildlifePressure` (`wildlife.ts:204`) draws `uniform(seed,'wildlife',clock.day,phase,index)` on the `wildlife`
stream and multiplies by `max(0, 1 - |day - 120|/90)` (`wildlife.ts:223-228`), rounded to 2 dp. No
`0.25 + 0.75x` baseline exists (prompt formula and caveat WLD-goose-02 are stale). Band: days 30-210; host crops
only; reproducible per seed/day/field/species.

## Evidence matrix

| Stage | Public tool/action | Exact schema | Availability | Handler | Engine mutation | Scheduler/Night | Persisted state | Observation/alert | Ledger/NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 identity | (engine constant) | n/a | always loaded | n/a | none | n/a | field seam only | catalogue in observation | none | `wildlife.ts:45-157` | source-verified |
| 1 obs caps | `scout_wildlife` | fallback `fieldId`,`field_id` | M/A/E | `registry/wildlife.ts:37` | appends <=12 records | tick persistence | `WildlifeObservationRecord[]` | 30-day stale label | scouting fee | `wildlife.ts:142-148` | source-verified |
| 2 pressure | (engine, called by tools) | n/a | host crop + planted | `wildlifePressure` | none (pure) | agronomy tick reads it | not persisted | via scout values | none | `wildlife.ts:204-231` | source-verified |

## Verdict

Stage 1: **fully functional** (stale prompt figures only).
Stage 2: **fully functional** for seeding, but see the band/window mismatch in `stage-02-threshold-damage.md`.
