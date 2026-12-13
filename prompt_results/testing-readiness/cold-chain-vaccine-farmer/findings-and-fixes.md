# Findings and fixes - cold-chain vaccine farmer

Ranked by severity. Each fix names the exact file/symbol and the regression scenarios that should
hold afterwards. Runtime behavior is **not re-probed**; findings are source-derived.

---

## F1 - HIGH - A failed cold-chain vaccination still counts as coverage and defers re-vaccination for a year

**Evidence**

- `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` marks the
  `HealthTaskRecord` `status: 'complete'` with `lastDoneYearIndex/Day = today` whether or not
  `coldChainRoll < efficacy`.
- `src/farmbench/engine/herd-health-programme.ts#healthProgrammeCoverage` and
  `src/farmbench/engine/livestock-disease.ts#programmeCoveragePct` count any complete, in-date task
  as done. `advanceHerdDisease` turns that into `programmeMultiplier = 0.5`
  (`src/farmbench/engine/livestock-health.ts#healthCoverageRiskFactor`).
- `recordCareTask(..., 'vaccinate', ...)` also grants the care spec's `healthDelta: 1`.
- No vaccination record is written, so immunity coverage is 0, but the agent-facing
  `coveragePct` is 100 and the annual due date is reset.

This is the "free coverage flag" the prompt defines as a finding.

**Fix**

1. `src/farmbench/engine/state/herd-state.ts#HealthTaskRecord`: add optional
   `vaccineEffective?: boolean` (and `vaccineEfficacy?: number`).
2. `herd-health-programme.ts#runHealthDiagnostic`: stamp those fields from `vaccineData` on the
   `updated` task. When `kind === 'vaccinate' && !effective`, keep the task due (do not advance the
   interval): set `status: 'scheduled'`, `dueYearIndex/dueDay` to the current clock and omit
   `lastDoneYearIndex/Day`, so the agent can retry rather than waiting 365 days.
3. `livestock-disease.ts#programmeTaskCounts` and `herd-health-programme.ts#healthProgrammeCoverage`:
   count a `vaccinate` task as done only when `task.vaccineEffective !== false`.
4. `src/farmbench/engine/care.ts#recordCareTask`: accept an optional
   `{ healthDelta?: number }`; pass `0` from `runHealthDiagnostic` when the cold-chain roll failed
   (the handling still stamps the care ledger, but no health is credited for an ineffective dose).
5. `src/farmbench/engine/state/invariants-extra.ts` (health-task loop around line 595): validate
   `vaccineEffective` is boolean and `vaccineEfficacy` is finite in 0..1.

**Regression scenarios**

- Positive: with `fridgeExcursions = 10`, `run_herd_diagnostic kind=vaccinate` returns
  `vaccineEffective: false`, writes no `herd.vaccinations` row, leaves the task due (so a second
  call is allowed), leaves `coveragePct` below 100 for that herd, and does not raise `healthPct`.
- Negative: a sound fridge (`efficacy = 1`) still writes one record with `efficacy = 1`, marks the
  task complete, and counts 100% coverage; a fatal error if a failed dose ever increments
  `coveragePct` or `healthPct`.

---

## F2 - MEDIUM - Direct-care vaccination stores full efficacy after a degraded cold-chain pass

**Evidence**

- `src/farmbench/tools/registry/animal-care.ts` line 619 calls
  `vaccinateHerd(candidate, pathogen, state.clock)` with no efficacy argument.
- `src/farmbench/engine/livestock-disease.ts#vaccinateHerd` defaults `efficacy = 1` and persists it.
- `vaccinationCoverageFor` credits `0.25 * storedEfficacy`, so a dose administered at efficacy 0.3
  still books 0.25 coverage instead of 0.075.

**Fix**

`animal-care.ts` line 619: `vaccinateHerd(candidate, vaccinatedPathogen ?? 'respiratory', state.clock, efficacy)`
using the `efficacy` already computed at line 602.

**Regression scenarios**

- Positive: with `fridgeExcursions = 6` (efficacy 0.4) and a passing roll, the stored record has
  `efficacy = 0.4` and `vaccinationCoverageFor` returns 0.1 per dose.
- Negative: with no herd-work seam (efficacy 1), the stored record is unchanged at `efficacy = 1`
  and coverage is 0.25.

---

## F3 - LOW - `get_herd_health_status` reports farm-wide coverage for a single-herd query

**Evidence**

- Tool description (`src/farmbench/tools/registry/herd-health.ts` lines 142-143): "Report one
  herd's ... programme coverage".
- Implementation line 160: `coveragePct: healthProgrammeCoverage(state)` iterates every herd, while
  `src/farmbench/engine/livestock-disease.ts#programmeCoveragePct(herd, clock)` is the per-herd
  helper used by the disease model.

An unhealthy herd can be masked by other herds' completed tasks, or penalized by them.

**Fix**

In `herd-health.ts` line 160 use
`coveragePct: herd === undefined ? 0 : (programmeCoveragePct(herd, state.clock) ?? 100)`
(import from `livestock-disease.ts`); optionally keep the farm-wide number under a distinct
`farmCoveragePct` key.

**Regression scenarios**

- Positive: two herds, one with a complete task and one with none - each status call returns its
  own value (null-task herd reported as 100 by the documented empty-programme convention, the
  other 100 only if its task is in date).
- Negative: a herd with a failed vaccination must not report 100 merely because a different herd
  has completed tasks.

---

## F4 - LOW - Cold-chain failure is not persisted or surfaced after the call

**Evidence**

- `HealthTaskRecord` has no cold-chain field; the `HEALTH_DIAGNOSTIC` notice message
  (`herd-health-programme.ts` line 390) prints only `result`.
- `vaccineEffective` exists only in the immediate tool response.

A later observer cannot tell a failed dose from a successful one without re-deriving efficacy
from the fridge counter, and the counter may have changed since.

**Fix**

Persist `vaccineEffective`/`vaccineEfficacy` on the task (F1) and add a distinct notice
`VACCINE_COLD_CHAIN_FAILED` with `enablingTool: 'manage_herd_work'` when the roll fails; include
`vaccineEffective` in `get_herd_health_status` task rows.

**Regression scenarios**

- Positive: after a failed dose, `get_herd_health_status` shows `vaccineEffective: false` and one
  `VACCINE_COLD_CHAIN_FAILED` notice exists.
- Negative: a successful dose emits no failure notice and shows `vaccineEffective: true`.

---

## F5 - LOW - No recovery path once excursions accumulate

**Evidence**

- `src/farmbench/engine/herd-work.ts` exposes only `schedule`, `weigh`, `trim`, `drench` and
  `status` through `manage_herd_work`; nothing resets `fridgeExcursions`.
- `checkVaccineFridge` resets `fridgeTempC` to 4..6 when power returns, but the excursion count is
  monotone, so efficacy never recovers.

This may be intended (degraded vaccine stock is a successful outcome), but it is not documented as
irreversible and there is no priced restock.

**Fix**

Either document irreversibility in `lat.md/livestock-systems.md#Herd-work days#Vaccine efficacy
after fridge excursions`, or add a priced `manage_herd_work action=service_fridge` handler that
requires `powerAvailable(state)`, charges a vaccine-restock cost, and resets
`fridgeExcursions` to 0 with `fridgeTempC = VACCINE_FRIDGE_TARGET_C`.

**Regression scenarios**

- Positive: after a service action with power on, `vaccineEfficacy` is 1 and a vaccination can
  succeed again.
- Negative: the service action is refused while unpowered, and no caller argument can reset
  excursions without the paid action.

---

## F6 - INFO - Short outages are invisible to the fridge because the outage clock advances first

**Evidence**

- `src/farmbench/engine/automation.ts` line 806 (`advancePowerNight`) runs in the `scheduler`
  system, before `src/farmbench/engine/labor-system.ts#runNightDomainPasses` calls
  `advanceHerdWorkNight`.
- A 1-day outage is already `gridUp: true` when the fridge is checked; a 2-day outage warms only
  to 8 C, below the 9 C threshold.

**Fix (optional)**

Capture the completed day's power verdict before `advancePowerNight` (for example a
`powerWasAvailableToday` scratch value passed into the labor Night context) and use it in
`checkVaccineFridge`, or document that only outages of three or more days affect the cold chain.

**Regression scenarios**

- Positive: a documented 3-day outage produces at least one excursion and efficacy below 1.
- Negative: no outage produces zero excursions; a powered farm with no seam returns state by
  reference.
