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

## Implementation status (2026-12-30)

All six findings are implemented and verified against the current tree. No finding is left as a follow-up. Runtime evidence uses the fixed-seed probe `seed = "1"` (`/tmp/probe-cold-chain-vaccine-farmer.ts`, run directly against `src/`).

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 | High | **Implemented and verified** | `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`: `vaccinationFailed` branch keeps the prior task status and `lastDone` on a failed cold-chain roll while still recording `result` and `vaccineEfficacy`/`vaccineEffective` | `bun test tests/unit/engine/herd-health-programme.test.ts` → `a failed cold-chain vaccination leaves no record or coverage and stays due` pass; probe: 10 excursions → `vaccinations=0`, `task.status='scheduled'`, `healthProgrammeCoverage=0`, `dueHealthTasks` includes `vaccinate` |
| F2 | High | **Implemented and verified** | `src/farmbench/engine/state/invariants-livestock.ts#assertHealthProgrammeConsistency`; wired as `health programme` domain in `src/farmbench/engine/state/invariants.ts#STATE_INVARIANT_DOMAINS` | `bun test tests/unit/engine/herd-health-programme.test.ts` → `invariants reject completed vaccination coverage without a live record` pass; probe: forged complete task without record throws `claims completed vaccination coverage with no live record`; valid post-failure state passes `assertStateInvariants` |
| F3 | Medium | **Implemented and verified** | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`: passes `coveragePct: healthProgrammeCoverage(state)` and `vaccineEfficacy: vaccineEfficacy(state)` into `advanceHerdDisease` (removed the duplicate import introduced by the edit) | `bun test tests/unit/w2-health.test.ts` → `a later fridge excursion re-degrades an existing full-potency record` pass (excursions 0 → no infection, 10 → `respiratory`); probe: live coverage `0.25 → 0` at 10 excursions |
| F4 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/animal-care.ts` `husbandry_task` vaccinate branch passes `efficacy` to `vaccinateHerd` as the fourth argument | `bun test tests/unit/w4-care.test.ts` → `a degraded husbandry vaccination stores the rolled efficacy` pass; probe: `vaccineEfficacy=0.3999…` stored on the record equals the rolled efficacy |
| F5 | Low | **Implemented and verified** | `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` `get_herd_health_status` now returns `vaccineEfficacy` and `vaccineEffective` (from the vaccinate task result); `runHealthDiagnostic` sets `result` from the cold-chain roll for `vaccinate` | `bun test tests/unit/engine/herd-health-programme.test.ts` → `get_herd_health_status exposes cold-chain efficacy and the last outcome` pass; probe: status shows `coveragePct: 0`, `vaccineEfficacy: 0`, `vaccineEffective: false` |
| F6 | Info | **Implemented and verified** | Same change as F1: a failed roll leaves `lastDone` unset, so the task stays due and retry is not locked out for 365 days (the veterinary fee is still charged per the paid-diagnostic rule) | `bun test tests/unit/engine/herd-health-programme.test.ts` → same-day retry after failure returns `ok: true`; probe confirms `retry same day ok = true` and `dueHealthTasks` still lists `vaccinate` |

### Intentional behavior changes

- A failed cold-chain vaccination no longer marks the `vaccinate` programme task complete: the task keeps its prior status/lastDone, so `healthProgrammeCoverage`/`programmeCoveragePct` and the downstream `healthProgrammeCoverage` disease multiplier no longer award free coverage.
- `husbandry_task` vaccination now stores the rolled cold-chain efficacy instead of `1.0`; a degraded dose grants proportionally less coverage.
- The Night tick now applies live cold-chain efficacy and farm-wide programme coverage to the disease risk; an existing record is re-degraded by later fridge excursions.
- `get_herd_health_status` exposes `vaccineEfficacy`/`vaccineEffective`, and the vaccinate task `result` now reflects the cold-chain outcome rather than the generic diagnostic draw.
- The new `health programme` invariant rejects a completed, in-date `vaccinate` task without a live vaccination record for the programmed pathogen.

### Golden / reference artifacts

No golden or reference artifacts were regenerated. The changed behavior only diverges on vaccination paths (failed cold-chain roll, degraded `husbandry_task` dose, live vaccine efficacy in the tick); a no-op golden run performs no vaccination and no fridge excursion, so the no-op hashes are unaffected. Any saved scenario that vaccinates a herd through a failed cold-chain roll or degraded cold chain would need regeneration, but none is part of this report's verification.
## Implementation status

Implemented and verified on 2026-12-30 against the current tree. No golden/reference artifacts were regenerated; the changes do not alter clean-farm no-op golden runs (no programme tasks and no vaccination records are touched there).

| Finding | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` | `tests/unit/engine/herd-health-programme.test.ts` → `a failed cold-chain vaccination leaves no record or coverage and stays due`; probe: coverage 0, task `scheduled`, no `lastDone` | A failed vaccinate roll no longer marks the task complete or stamps `lastDone`; the task stays due with `result: 0` |
| F2 | High | Implemented and verified | `src/farmbench/engine/state/invariants-livestock.ts#assertHealthProgrammeConsistency`; `src/farmbench/engine/state/invariants.ts#STATE_INVARIANT_DOMAINS` | `tests/unit/engine/herd-health-programme.test.ts` → `invariants reject completed vaccination coverage without a live record`; probe: forged complete state throws `herd H-001 claims completed vaccination coverage with no live record` | State invariants now reject a completed in-date `vaccinate` task without a live matching vaccination record |
| F3 | Medium | Implemented and verified | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | `tests/unit/w2-health.test.ts` → `live cold-chain efficacy reaches the night tick > a later fridge excursion re-degrades an existing full-potency record` (seed `cc-202638`) | The Night tick now passes live `vaccineEfficacy(state)` into `advanceHerdDisease`, so later excursions re-degrade stored records. `coveragePct` intentionally left on the per-herd `programmeCoveragePct` fallback: `healthProgrammeCoverage` returns `100` for an empty programme, and passing that directly would cut disease risk 50% with no programme. |
| F4 | Medium | Implemented and verified | `src/farmbench/tools/registry/animal-care.ts` (`husbandry_task` vaccinate branch) | `tests/unit/w4-care.test.ts` → `a degraded husbandry vaccination stores the rolled efficacy` | A degraded husbandry vaccination now stores the rolled efficacy instead of `1.0` |
| F5 | Low | Implemented and verified | `src/farmbench/tools/registry/herd-health.ts` (`get_herd_health_status`); `src/farmbench/engine/herd-health-programme.ts` (vaccinate `result`) | `tests/unit/engine/herd-health-programme.test.ts` → `get_herd_health_status exposes cold-chain efficacy and the last outcome`; probe status payload `vaccineEfficacy: 0, vaccineEffective: false` | `get_herd_health_status` now exposes `vaccineEfficacy` and the last `vaccineEffective` outcome; a vaccinate task's `result` is the cold-chain outcome (0/1), not a generic draw |
| F6 | Info | Implemented and verified | Fixed by F1 (`runHealthDiagnostic`) | `a failed cold-chain vaccination leaves no record or coverage and stays due` asserts an immediate retry returns `OK`; probe: fee still charged (−2500 cents) but retry code `OK` | Failed attempts still cost the veterinary fee, but no longer lock retries out for 365 days |
