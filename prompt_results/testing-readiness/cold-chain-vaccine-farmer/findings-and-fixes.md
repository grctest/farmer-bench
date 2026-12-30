# Findings and fixes

Re-derived on 2026-12-29 from the current tree with a fixed-seed runtime probe (`seed = "1"`). Evidence classes: `source-verified`, `runtime-probed`. No live model provider was invoked.

## F1 — High: a failed vaccination still books 100% programme coverage

**Where:** `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` (task marked `status: 'complete'` at lines 286–297 before the cold-chain roll at lines 350–382); consumed by `healthProgrammeCoverage` (lines 516–527) and `programmeCoveragePct` (`src/farmbench/engine/livestock-disease.ts` lines 196–211, 315).

**Observed:** with 10 excursions, `runHealthDiagnostic` returns `vaccineEfficacy: 0`, `vaccineEffective: false` and writes no vaccination record, yet the `vaccinate` task is `complete` and `healthProgrammeCoverage(state)` / `get_herd_health_status.coveragePct` return **100**. `advanceHerdDisease` then applies `healthCoverageRiskFactor(100)` = 0.5, halving annual risk (0.030 → 0.015) without any record. This is the free coverage flag the prompt warns about.

**Fix:** in `runHealthDiagnostic`, do not write the completed task on a failed vaccination roll. For `kind === 'vaccinate'`, only set `status: 'complete'` and `lastDoneYearIndex/lastDoneDay` when `effective` is true, or add a `status: 'failed'` variant that `healthProgrammeCoverage` and `programmeCoveragePct` exclude. Keeping `lastDone` unset on failure also keeps the task due rather than suppressing it for 365 days.

## F2 — High: `assertStateInvariants` accepts claimed coverage without a record

**Where:** `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (line 256); `src/farmbench/engine/state/invariants-livestock.ts#assertVaccinationRecords` (lines 27–52); `src/farmbench/engine/state/invariants-extra.ts#assertHerdWorkState` (lines 1150–1206).

**Observed:** after the failed vaccination, `assertStateInvariants(result.state)` does not throw and every `stateInvariantVerdicts` domain is `ok: true`. Validation is structural only (record caps/dates/efficacy range, fridge temp 0..40, excursions ≥ 0); no domain compares completed `vaccinate` tasks with `herd.vaccinations`.

**Fix:** add a livestock/health-programme invariant (e.g. `assertHealthProgrammeConsistency` in `invariants-livestock.ts`, wired into `STATE_INVARIANT_DOMAINS` in `invariants.ts`) that throws when a herd has a `vaccinate` task with `status === 'complete'` and `lastDone` inside the 365-day interval but no `herd.vaccinations` record covering `HEALTH_TASKS.vaccinate.pathogen` issued on/after `lastDone`. This makes the F1 state unrepresentable rather than merely miscalculated.

## F3 — Medium: live tick never passes live `vaccineEfficacy` to the disease model

**Where:** `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (call at line 1142) and `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (optional inputs `coveragePct` line 234 and `vaccineEfficacy` line 236).

**Observed:** the Night tick calls `advanceHerdDisease` without `coveragePct` or `vaccineEfficacy`. Consequently (a) coverage falls back to task-status-derived `programmeCoveragePct`, and (b) `vaccinationCoverageFor` is not scaled by the live fridge efficacy; protection reflects only the `efficacy` stamped on the record at dose time. An agent that vaccinates at full efficacy and later loses power keeps full record potency until the record expires. The accepted `vaccineEfficacy` input is unreachable from production callers.

**Fix:** pass `vaccineEfficacy(state)` (and `healthProgrammeCoverage(state)` if farm-wide coverage is intended) into the `advanceHerdDisease` input object in `advanceHerdForTick`. If protection is intentionally frozen at dose time, remove the unused `vaccineEfficacy` override from `advanceHerdDisease` / `vaccinationCoverageFor` so the API does not imply a live coupling that does not exist.

## F4 — Medium: `husbandry_task` stores full 1.0 efficacy after a 0.5 roll

**Where:** `src/farmbench/tools/registry/animal-care.ts`, `husbandry_task` vaccinate branch, lines 638–650.

**Observed (seed 1, 5 excursions):** `tool.invoke` returns `vaccineEfficacy: 0.5`, `vaccineEffective: true` (seeds 2 and 3), but the stored record has `efficacy: 1` because `vaccinateHerd(candidate, pathogen, state.clock)` omits the fourth argument (default `efficacy = 1`). The `run_herd_diagnostic` path correctly passes `efficacy`.

**Fix:** pass `vaccineColdChain.efficacy` as the fourth argument:
`vaccinateHerd(candidate, vaccinatedPathogen ?? 'respiratory', state.clock, efficacy)`.

## F5 — Low: health readout hides the cold-chain state behind `coveragePct: 100`

**Where:** `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` (`get_herd_health_status`, lines 150–171); `src/farmbench/engine/herd-health-programme.ts` (vaccinate `result` at lines 284–291).

**Observed:** `get_herd_health_status` returns `coveragePct: 100` and `due: []` with no `vaccineEfficacy` field, while `manage_herd_work status` and `observe` do expose `vaccineEfficacy: 0`. The vaccinate task's `result` is an unrelated seeded 0/1 draw (`draw < 0.85`) that can be 1 even when the cold-chain roll failed (seed 1 returned `result: 0`, seed 2 with `allowEarly` returned `result: 1` while still ineffective).

**Fix:** include `vaccineEfficacy: vaccineEfficacy(state)` and the last `vaccineEffective` outcome in `get_herd_health_status`; for `vaccinate` set `result` from the cold-chain outcome (or add a dedicated field) instead of the generic diagnostic draw.

## F6 — Info: failure charges the veterinary fee and suppresses retry

**Where:** `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` (fee posting at lines 396–414; due check at lines 242–272).

**Observed:** every failed attempt costs 2,500 cents; the next-day retry without `allowEarly` returns `TASK_NOT_DUE` with `nextDueYearIndex: 1`. Charging for the attempt is consistent with the documented "diagnostics are paid" rule, but combined with F1 it means the agent pays, gets no record, and loses the ability to retry for a year.

**Fix (with F1):** leave the task due when the cold-chain roll fails so retry is possible without `allowEarly`, while still charging for the attempt.

## Paths that passed

- `vaccineEfficacy` decay: 0.1 per excursion, clamp to 0 at 10 excursions (`vaccine-efficacy.ts:8`).
- Outage coupling: `advanceHerdWorkNight` warms only when `powerAvailable(state)` is false and counts the 9 °C excursion (`herd-work.ts:816-852`; verified with and without a usable generator).
- `runHealthDiagnostic` reports degraded efficacy from persisted state (`herd-health-programme.ts:350`).
- Failed roll writes no vaccination record and `vaccinationCoverageFor` returns 0 (`livestock-disease.ts:129-155`).
- Downstream: the unprotected herd still takes the real disease hit (seed 1, year 4 day 39: severity 0.3, 14 days, quarantined).