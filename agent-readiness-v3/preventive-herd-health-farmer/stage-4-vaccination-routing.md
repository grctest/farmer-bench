# Stage 4 — Vaccination routing

**Question:** Does a scheduled vaccination route through the disease path with real efficacy, and does that efficacy reflect the cold chain?

## Intended behavior (lat.md)

`lat.md/livestock-systems.md#Preventive herd health` says `runHealthDiagnostic` "routes vaccination through `vaccinateHerd`" (`[[src/farmbench/engine/livestock-disease.ts#vaccinateHerd]]`). `lat.md/livestock-systems.md#Disease and health` says pathogen, vaccination, treatment and withdrawal gate sale, with `HERD_PATHOGENS` and `advanceHerdDisease` driving infection. `lat.md/livestock-systems.md#Herd-work days` ties the vaccine fridge to efficacy: `advanceHerdWorkNight` warms the fridge without power, "lowering `vaccineEfficacy`."

## What works now

- **`vaccinate` routes into the real disease path.** Seed-1 probe: `run_herd_diagnostic {kind:'vaccinate'}` returned `OK result 1` and wrote `herd.vaccinations = [{pathogen:'respiratory', yearIndex:0, day:2, expiresDay:2, expiresYearIndex:1}]` (`src/farmbench/engine/herd-health-programme.ts:181-183` -> `src/farmbench/engine/livestock-disease.ts:89-107`). The `HEALTH_TASKS.vaccinate` profile hardcodes `pathogen: 'respiratory'` (`:23`).
- **The vaccination record genuinely reduces disease introduction.** `advanceHerdDisease` computes `vaccinationCoverage = min(1, vaccinations.length * 0.25)` and scales annual risk by `(1 - vaccinationCoverage)` (`src/farmbench/engine/livestock-disease.ts:56-66`). This runs at Night from `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:483-496`), so four records drive annual risk to zero — a real state effect, not a notice.
- **A second, cold-chain-aware vaccination path exists.** `manage_livestock action=vaccinate` (`src/farmbench/tools/registry/animal-care.ts:256-282`) rolls `vaccineEfficacy(state)`, only calls `vaccinateHerd` when the seeded `coldChainRoll < efficacy`, and reports `vaccineEfficacy`/`vaccineEffective` in the result. This path is functional and consistent with the docs.

## What is broken or missing now

- **PHH-3 (High) — the health-programme vaccination ignores the cold chain.** `runHealthDiagnostic` calls `vaccinateHerd` directly (`src/farmbench/engine/herd-health-programme.ts:181-183`) with no `vaccineEfficacy` roll. Probe: after three outage nights produced `vaccineEfficacy 0.8` and `fridgeExcursions 2`, a programme `vaccinate` still added a vaccination record (count `0 -> 1`). The persona that uses the advertised health tool therefore gets full protection from warm vaccine, while a `husbandry_task vaccinate` operator does not. This is an inconsistency between two routes to the same state.
- **PHH-6 (Medium) — intervals are not enforced, so coverage can be maxed on day 1.** `runHealthDiagnostic` has no `taskIsDue` / `status` check; re-running `vaccinate` is always `OK`. Probe: four same-day calls produced four vaccination records (`vaccinations.length 4`), i.e. `vaccinationCoverage = 1`, zeroing the entire year's disease risk for 4 x 2,500 = 10,000 cents. The same repetition also triggers the PHH-1 notice-id crash. The `intervalDays:365` published in `HEALTH_TASKS` is never used to gate execution.
- **PHH-13 (Low) — expiry fields are dead.** `vaccinateHerd` stores `expiresDay`/`expiresYearIndex` (`src/farmbench/engine/livestock-disease.ts:94-102`), but `advanceHerdDisease` counts every record regardless of date (`:56-57`). Within a single 365-day run this is harmless, but a multi-year run keeps protection forever after one shot.
- **Pathogen choice is fixed.** `HEALTH_TASKS.vaccinate.pathogen = 'respiratory'` (`src/farmbench/engine/herd-health-programme.ts:23`), yet `HERD_PATHOGENS` lists four. When `advanceHerdDisease` picks a pathogen by `(day + id.length) % 4` (`src/farmbench/engine/livestock-disease.ts:75-78`), a respiratory-only vaccine cannot match a mastitis/enteric/lameness challenge. The disease model treats coverage generically (any vaccination reduces all risk), so this currently has no gameplay effect, but it makes "diagnostic-driven vaccination" a misnomer: nothing reads the diagnostic result to choose a pathogen.

## Exact fixes

- PHH-3 — Factor `vaccineEfficacy(state)` into `runHealthDiagnostic` for `kind === 'vaccinate'`, mirroring `src/farmbench/tools/registry/animal-care.ts:256-282`: roll on the seed-addressed stream, call `vaccinateHerd` only when effective, and return `vaccineEfficacy`/`vaccineEffective` in data. Cite from `lat.md/livestock-systems.md#Herd-work days`.
- PHH-6 — Before executing, call `taskIsDue(task, absoluteDay(clock.yearIndex, clock.day))` and reject with `TASK_NOT_DUE` (or allow a paid early re-dose but do not add a second vaccination record within `intervalDays`). Add a dispatcher test asserting the second same-day `vaccinate` is rejected and notice ids stay unique.
- PHH-13 — In `advanceHerdDisease`, count only records whose `(expiresYearIndex, expiresDay)` is still in date; add a pure-function test across a year boundary.
- Let the agent pass a `pathogen` argument bounded by `HERD_PATHOGENS` (default the profile value) and make `advanceHerdDisease` reduce risk primarily for the matching pathogen, so a diagnostic result can genuinely drive the choice.
