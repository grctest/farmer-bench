# Verification - livestock worker

## Evidence setup

- Seed: `42`
- Ruleset: current tree
- Opening scenario: `standard diversified farm`
- Horizon: `365` days
- Runtime: **not re-probed**. The audit brief forbids `bun test`, the full check chain, a live
  provider and the lat CLI, and no fixed-seed dispatcher probe was authorized.

## Verified from source

- Wage band `1600-2800` c/hr and role->band mapping; band validation at hire.
- `milker`/`stockperson` are specialties (minSkill 0.5), not role strings; specialty assignment
  enforces the floor.
- Standing-duty creation, capacity reserve, rotation, attendance statuses, morale/reliability
  effects and overdue alerts.
- Night-work exposure increments and night fatigue/recovery arithmetic.
- Bedding staleness -> care health penalty -> Night herd tick, plus dairy mastitis pressure.
- Injury/illness/quit paths, comp-claim posting, payroll settlement and premium.
- Observation of specialty, duty status, standing duties, night exposure and bedding age.

## Not verified

- Any end-to-end 365-day season, profitability, or second-season persistence (no harness run).
- The generated fallback input schema for `manage_workforce` (the fallback table is a minified
  JSON; without a shell it could not be inspected, so schema parity for `specialty`, `assignees`,
  `intervalDays`, `dutyId` and `limitCents` is **unconfirmed**, not found missing).
- Runtime success of any dispatcher path; source-only evidence can prove defects, not success.

## Queries used

- `grep` patterns over `src/farmbench`: `livestock|milker|stockperson|WORKER_SPECIALTIES|SPECIALTY_FOR_OPERATION|minSkill`,
  `beddingAge|lastBedding|bedding`, `nightWorkExposure|nightWorkRecoveryDays`,
  `1600|2800|1700|3000|ROLE_WAGE_BAND`, `cdlGateForHaul|FARM_CDL_EXEMPT_MILES`.
- `glob`: `src/farmbench/engine/*.ts`, `src/farmbench/tools/registry/*.ts`,
  `src/farmbench/catalog/data/labour/*.json`, `lat.md/*.md`.
- `lat_search` "livestock worker standing duties bedding welfare specialties" returned no results,
  so grounding used direct reads of `lat.md/machinery-labor.md`, `lat.md/livestock.md`,
  `lat.md/livestock-systems.md`, `lat.md/community-welfare.md`, `lat.md/scheduler.md` and
  `lat.md/engine-support.md` plus the source files cited in the stage documents.

## Evidence-class summary

- source-verified: all stage matrix rows and all four findings.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.
