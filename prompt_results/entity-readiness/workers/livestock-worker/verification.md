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

## Enhancement pass

Re-verified against current source in this pass (no runtime probe; fixed setup unchanged: seed 42,
current ruleset, "standard diversified farm", 365 days):

- LW-01: `nightWorkExposure` is only written at `tools/registry/labor.ts:1375` and only read at
  `labor-system.ts:720,901`; the recovery block `:897-916` never clears it. **Confirmed.**
- LW-02: blocker branch `workforce.ts:671-706` stamps `lastDone`; the rolled-attendance branch
  `:788-803` does the same on `no_show`. **Confirmed, scope corrected.**
- LW-03: herd-less duties still pay hours through `dutyHoursForWorkerOnDay`
  (`workforce.ts:901-927`) while care is skipped at `:716-718`. **Confirmed.**
- LW-04: `DutyCompletionRecord` has no `phase`; the duty record is always `'morning'`
  (`workforce.ts:134,353`) while `advanceStandingDuties` runs inside `advanceDelegationNight`
  (`delegation.ts:424`, from `labor-system.ts:495,621`). **Corrected wording.**
- NEW-01: `workerSeams[].nightExposureCount` is written at `labor.ts:1353-1361`, displayed at
  `observe-views.ts:3096`, and never read or reset. **New (Low).**

What could not be re-verified: runtime behaviour of any path (no dispatcher probe authorized) and the
generated fallback input schema for `manage_workforce` (minified JSON not inspectable without a
shell). Grep/read queries used: `nightWorkExposure`, `nightWorkRecoveryDays`, `nightExposureCount`,
`advanceStandingDuties`, `dutyHoursForWorkerOnDay`, `beddingStalenessPenaltyPerDay`, `settleWorkerPay`,
`careTaskBlocker`, `standingDutyAlerts`, plus direct reads of `workforce.ts`, `labor-system.ts`,
`delegation.ts`, `tools/registry/labor.ts` and `observe-views.ts`.

Evidence-class summary for this pass: source-verified - 2 confirmed (LW-01, LW-03), 2 corrected
(LW-02 scope, LW-04 wording), 0 invalidated, 1 new (NEW-01); no committed-artifact, runtime-probed or
historical claims relied on.
