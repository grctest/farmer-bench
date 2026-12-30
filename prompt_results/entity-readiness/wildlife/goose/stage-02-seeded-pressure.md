# Stage 2 — Seeded seasonal pressure

## Scope

Verify that `wildlifePressure` draws goose pressure from the dedicated `wildlife` RNG stream, multiplies the uniform draw by a triangular seasonal band `max(0, 1 − |day − 120| / 90)` rounded to 2 decimal places, has no out-of-season baseline, and is reproducible for a fixed seed.

## Stage verdict

**Fully functional (source-verified).** The draw is stream-addressed, seasonal and baseline-free, and both the draw and the scouting noise are keyed by seed, year, day and field.

## Evidence matrix

| Gate | Exact source | Observation | Evidence class | Pass |
|---|---|---|---|---|
| Stream exists | `src/farmbench/core/rng.ts#RNG_STREAMS` line 74 | `'wildlife'` is a published stream | source-verified | yes |
| Seed + phase key | `wildlife.ts#wildlifePressure` lines 245–250 | `rngPhaseCoordinate(clock.yearIndex, 'wildlife', 'field', field.id)` | source-verified | yes |
| Draw | `wildlifePressure` line 258 | `uniform(seed, 'wildlife', clock.day, phase, speciesIndex)` per species in `WILDLIFE_IDS` order | source-verified | yes |
| Seasonal band | lines 268–272 | `Math.max(0, 1 - Math.abs(clock.day - 120) / 90)`; `Math.round(raw * seasonal * 100) / 100` | source-verified | yes |
| No baseline | lines 268–272 | `0` outside the band; no added constant | source-verified | yes |
| Non-host / fallow | lines 254–257 | not in `profile.crops` → `0`; `cropStand` absent → `cropId = 'fallow'` → `0` | source-verified | yes |
| Vulnerable window gate | lines 261–267 | day `< 0` or `> 150` → `0` | source-verified | yes |
| Replay determinism | same seed/day/year/field/species index | pure function of inputs; no wall clock or mutable RNG state | source-verified | yes |
| Scouting noise | `wildlifeObservation` lines 291–314 | separate phase (`'wildlife'`, `'scout'`, field.id), noise indices `20 + index`, multiplier clamped `0.5–2`, all-zero preserved | source-verified | yes |
| Damage window | `wildlifeVulnerableOnDay` lines 577–589 | requires a planted stand (`daysPlantedFor >= 0`) and `0 <= day <= 150` | source-verified | yes |

## Complete trace

- **Public tools.** `scout_wildlife` calls `wildlifeObservation(field, state.clock, seed, 1)` (`src/farmbench/tools/registry/wildlife.ts`, lines 60–65); `get_wildlife_status` calls `wildlifePressure` only as a fallback for recommendations (see WLD-GOOSE-02; the draw itself is correct); `install_wildlife_control` passes the run seed into `installWildlifeControl` as the optional payback fallback seed.
- **Registration / availability.** `scout_wildlife` is order 91.1, phase `M/A/E`, domain `field_work`, no state prerequisite.
- **Handler → engine mutation.** `recordWildlifeObservation` (`wildlife.ts`, lines 862–917) validates species keys, prunes observations older than 30 days, enforces the 12-record cap, and appends a `{id, yearIndex, day, values}` record. On an unseamed field with an all-zero draw it returns `recorded: false` without mutating state (resolved WLD-*-08).
- **Scheduler / tick caller.** No scheduler entry. Pressure is recomputed on demand during each `agronomy` tick by `createAgronomySystem` (agronomy.ts, line 1205), which runs inside `runTick` (tick.ts, line 83; canonical order index 4).
- **Persisted state and invariants.** `field.wildlife.observations` is persisted; the 12-record cap and 0..1 value range are enforced again in `assertCropAnimalCareState` (`invariants-extra.ts`, lines 621–646).
- **Observation / alert.** Noisy pressure is published by `fieldDecisionProjection` (`observe-alerts.ts`, lines 4479–4590); fresh-only alerts come from `wildlifeAlerts` (`wildlife.ts`, lines 920–971); both are labelled advisory (`settlementInput: false`) at the observation fan-in.
- **Ledger / NAV.** No posting; seeding only.

## Arithmetic check (fixed seed, source-derived)

For a fixed `seed`, `clock` (`yearIndex`, `day`) and field `f`, `wildlifePressure` returns the goose value

`round(U(seed, 'wildlife', day, JSON.stringify([yearIndex, 'wildlife', 'field', f.id]), 1) × max(0, 1 − |day − 120| / 90) × 100) / 100`

for `cropId in {corn, corn_early, soybean, winter_wheat}` and `0 ≤ day ≤ 150`, otherwise 0. At peak day 120 the band is 1, so the value is `round(U × 100)/100`. On day 150 the band is `1 − 30/90 = 0.667`. On day 210 the band would be 0 but the 0–150 gate already returns 0. A different seed, day, year or field yields an independent draw; a second season re-draws (`yearIndex` is in the phase coordinate) but is deterministic per year. No runtime probe was needed to establish these source properties.

## Notes

- The `wildlifeObservation` noise is additive up to ±0.25 and is clamped to 0..1; the all-zero shortcut ensures an absent animal is not fabricated. However, the status/payback surfaces bypass this noise when the sighting is stale — see WLD-GOOSE-02.
- The reported caveat that the 90-day spread reaches 59 days past the 150-day vulnerable window is not a live defect: both pressure and vulnerability gate on `vulnerableToDay = 150` first.
