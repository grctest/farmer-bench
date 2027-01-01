# Findings and fixes

Re-derived 2026-12-29 from the current tree for
`prompts/scenario-prompts/48-preventive-herd-health-farmer.md`.
All evidence is `source-verified`; no runtime probe was run.

Severity: **Critical** (core-loop blocker, state corruption, harness crash,
money mint) · **High** (advertised capability dead, materially misleading,
economically exploitable, major compliance gap) · **Medium** (partial mechanic,
hidden state, material agent friction) · **Low** (localized schema/doc/helper
drift).

| Id | Severity | Status | Finding |
|---|---|---|---|
| PHH-1 | High | Open | `TASK_NOT_DUE` / `CERT_REQUIRED` are unregistered result codes → dispatcher `HARNESS_ERROR` |
| PHH-2 | High | Open | Coverage denominator counts only scheduled tasks and is unweighted |
| PHH-3 | Medium | Open | `get_herd_health_status` publishes farm-wide 100% coverage instead of the per-herd value |
| PHH-4 | — | Resolved | Caller `operatorSkill` no longer trusted |
| PHH-5 | Medium | Open | Programme vaccination hard-coded to `respiratory`; `pathogen` silently ignored |
| PHH-6 | — | Resolved | `taskIsDue` gate returns `TASK_NOT_DUE` (see PHH-1 for its registration) |
| PHH-7 | Medium | Open | Cold-chain excursions never recover and cannot be repaired |
| PHH-8 | Low | Open (still open) | `herdWorkFor` returns a synthetic perfect fridge |
| PHH-9 | Medium | Open | `preg_check` / `lameness_score` results have no downstream consumer |
| PHH-10 | Low | Open | `allowEarly` is unreachable (schema/validation drift) |
| PHH-11 | Low | Open (still open) | Alternate `call_vet` route does not stamp the care ledger |
| PHH-12 | Medium | Open | Free reschedule resets the due date and bypasses the interval gate |
| PHH-13 | High | Open | Preventive programme is economically negative by source arithmetic |
| PHH-14 | Low | Open | `'missed'` status and the 12-task cap are unreachable |
| PHH-15 | Low | Open | `husbandry_task task=vaccinate` stores efficacy 1 regardless of cold chain |
| PHH-16 | Low | Open | Diagnostics accept zero-head herds and non-species-appropriate tasks |

---

## PHH-1 — Unregistered refusal codes become `HARNESS_ERROR` (High)

**Finding.** `runHealthDiagnostic` returns `code: 'CERT_REQUIRED'`
(`src/farmbench/engine/herd-health-programme.ts:246`) and `code: 'TASK_NOT_DUE'`
(line 269). Neither is in `TOOL_RESULT_CODES` (`src/farmbench/tools/tool-codes.ts:750`),
so `isKnownToolCode(code)` is false. `invokeToolDispatch`
(`src/farmbench/runner/dispatcher.ts:1615`) then converts the whole result into
`HARNESS_ERROR` and pushes a harness fault (`pushHarnessError`), dropping
`nextDueDay`/`nextDueYearIndex`/`nextDueDate`. Every ordinary "call the
diagnostic a second time" or "use an uncertified worker" becomes a harness
fault rather than an actionable refusal.

**Fix.** Add `TASK_NOT_DUE` and `CERT_REQUIRED` to
`TOOL_RESULT_CODES` in `src/farmbench/tools/tool-codes.ts` (with a boundary
test that scans every `code:` literal in `src/farmbench/engine/herd-health-programme.ts`).
Optionally have `dispatcher.ts` preserve the refusal `data` when it wraps an
unknown code.

- **Positive regression:** run_herd_diagnostic twice on consecutive days for one
  scheduled task → first `OK`; second `ok:false, code:'TASK_NOT_DUE'` with
  `nextDueDay`, `nextDueYearIndex`, `nextDueDate`, and no `harnessErrors` entry.
- **Negative regression:** a named worker lacking `vet_assistant` runs
  `vaccinate` → `ok:false, code:'CERT_REQUIRED'`, state and ledger unchanged,
  no harness fault.

## PHH-2 — Coverage denominator is scheduled-only and unweighted (High)

**Finding.** `healthProgrammeCoverage` (`herd-health-programme.ts:516`) and
`programmeCoveragePct` (`livestock-disease.ts:199`) divide completed tasks by
`herd.healthProgramme.tasks.length` — the tasks the agent chose to schedule.
Scheduling only `lameness_score` and completing it gives coverage 100 and the
full `healthCoverageRiskFactor` 50% hazard reduction, equivalent to completing
all five `HEALTH_TASKS`. Coverage is also unweighted (a 900c lameness score is
worth the same as five tasks).

**Fix.** Score against the full published `HEALTH_TASKS` set (per-species
weights), not the scheduled subset: `total = HEALTH_TASKS.length`, `done` =
count of published kinds with a complete in-date record. Publish
`missingKinds` so the agent sees what is missing.

- **Positive regression:** schedule and complete only `lameness_score` →
  coverage is 20 (not 100); `advanceHerdDisease` multiplier is 0.9 (not 0.5).
- **Negative regression:** schedule and complete all five in date → coverage
  100, multiplier 0.5; letting one lapse drops coverage below 100.

## PHH-3 — Status read shows farm-wide coverage, 100 when nothing is scheduled (Medium)

**Finding.** `get_herd_health_status` sets
`coveragePct: healthProgrammeCoverage(state)` (`registry/herd-health.ts:166}`);
`healthProgrammeCoverage` returns `100` when no task is scheduled
(`herd-health-programme.ts:523`). The live Night tick instead uses
`programmeCoveragePct(herd, input)`, which returns `null` when unscheduled, and
`advanceHerdDisease` maps `null → multiplier 1` (no protection). On a
multi-herd farm the tool reports the farm average while the engine uses the
queried herd's own value.

**Fix.** In `registry/herd-health.ts#get_herd_health_status`, return
`coveragePct: programmeCoveragePct(herd, state.clock)` (per herd) and expose the
farm aggregate as a separate field. Change `healthProgrammeCoverage` to return
`null` (or 0) when `total === 0` so the readout matches the engine. Fix the
same `total===0 → 100` fallback in `livestock-disease.ts#programmeCoveragePct`
consumers if any.

- **Positive regression:** a herd with no scheduled tasks reports
  `coveragePct: 0/null`; a two-herd farm with only H-001 covered reports 0 for
  H-002.
- **Negative regression:** one herd with all five complete reports 100 and the
  risk factor is 0.5.

## PHH-4 — Caller-trusted `operatorSkill` (Resolved)

**Finding (historical).** The handler previously forwarded caller
`operatorSkill` to `runHealthDiagnostic`.

**Current state (re-verified).** `registry/herd-health.ts:91` uses
`routineOperatorSkill(state, operatorId)`; a supplied `operatorSkill` is echoed
in `ignoredArgs` (line 93) and never used.

- **Positive regression:** pass `operatorSkill: 1` with the owner → skill is
  `OWNER_ROUTINE_SKILL` (1) and the echo shows `ignoredArgs: ['operatorSkill']`.
- **Negative regression:** pass `operatorSkill: 1` while naming an unqualified
  worker → `OPERATOR_NOT_QUALIFIED`/`SKILL_TOO_LOW`, unchanged state.

## PHH-5 — Vaccination hard-coded to `respiratory`; `pathogen` silently ignored (Medium)

**Finding.** `HEALTH_TASKS.vaccinate.pathogen` is the literal `'respiratory'`
(`herd-health-programme.ts:28`). The `run_herd_diagnostic` handler never reads a
`pathogen` argument, and the generated schema does not declare it — yet the
validation surface (`validationSchemaFor`, which includes ALL_TOOL_ARG_KEYS)
admits `pathogen`, and `unsupportedToolArgs` skips undeclared keys, so
`pathogen: 'enteric'` is accepted at the boundary and silently dropped. Only
`husbandry_task task=vaccinate` honours a pathogen.

**Fix.** Add an optional `pathogen` to the `vaccinate` task profile and
`HealthTaskRecord` (or a per-task argument), admit and store it in
`scheduleHealthProgramme`, have `runHealthDiagnostic` read
`task.pathogen ?? 'respiratory'`, and reject unknown pathogens. For
`run_herd_diagnostic`, either accept and echo `pathogen` or reject it
explicitly.

- **Positive regression:** schedule `vaccinate` with `pathogen:'enteric'`, run
  it → vaccination record has `pathogen: 'enteric'`, and
  `vaccinationCoverageFor(herd,'enteric',...)` is 0.25.
- **Negative regression:** pass `pathogen` to `run_herd_diagnostic` → echoed as
  `ignoredArgs` (or rejected), never silently dropped; unknown pathogen is
  `VALIDATION_ERROR`.

## PHH-6 — Due gate (Resolved)

**Finding (historical).** Diagnostics could run regardless of schedule date.

**Current state (re-verified).** `runHealthDiagnostic` calls
`taskIsDue(task, now)` (`herd-health-programme.ts:252`) and refuses with
`TASK_NOT_DUE` + next-due projection when not due (line 269). Note the code is
unregistered (PHH-1).

- **Positive regression:** task last done day 1 with a 30-day interval; a call
  on day 10 → `TASK_NOT_DUE` with `nextDueDay = 31`.
- **Negative regression:** a call on day 31 → executes.

## PHH-7 — Cold-chain excursions never recover (Medium)

**Finding.** `checkVaccineFridge` increments `fridgeExcursions` every night the
temperature is ≥ 9 °C (`herd-work.ts:833`); nothing ever decrements or resets
it (the only other write is the initial `0`). Returning power restores the
temperature but not the count. `manage_herd_work` has no fridge/service action,
so `vaccineEfficacy` can never come back after ten excursion nights, and the
`enablingTool` hints (`manage_herd_work`, `repair_infrastructure_asset`) cannot
repair it. An excursion is also counted per night, not per episode.

**Fix.** Add a recovery path: a new `manage_herd_work action=service_fridge`
(paid, once per phase) that clears or halves `fridgeExcursions`, and/or decay
one excursion per clean powered night. Track an `fridgeExcursionActive` flag so
one continuous outage counts one episode.

- **Positive regression:** emulate a 4-night outage then restore power and call
  `service_fridge` → temperature 4–6 °C and efficacy restored to 1.
- **Negative regression:** while still unpowered, `service_fridge` is refused
  and efficacy keeps falling.

## PHH-8 — Synthetic perfect fridge (Low, still open)

**Finding.** `herdWorkFor` (`herd-work.ts:118`) returns
`{ fridgeTempC: 4, fridgeExcursions: 0 }` when no seam exists. `get_herd_status`
(`registry/foundation.ts:445`), `get_observation` (`observe.ts:921`) and
`manage_herd_work status` therefore report a perfect cold chain on a farm that
never created a fridge. The first `run_herd_diagnostic kind=vaccinate` also
materialises this synthetic seam before reading efficacy
(`herd-health-programme.ts:341-346`), so a programme-only powered farm always has
efficacy 1.

**Fix.** Do not synthesize a fridge for reads; publish an explicit
`fridgeMaterialized: false` (or `fridge: null`) until `advanceHerdWorkNight`
creates it. Create the seam on the first Night regardless of power (or on first
vaccination) with the real temperature, and never let the act of reading (or
vaccinating) assume 4 °C / 0 excursions.

- **Positive regression:** a fresh powered farm reads `fridgeMaterialized: false`
  (no synthetic 4 °C) until the Night pass.

## PHH-9 — `preg_check` and `lameness_score` results are inert (Medium)

**Finding.** `runHealthDiagnostic` stores `result` for all five kinds, but only
`fec` (read by `manage_herd_work` drench via `derivedFec`) and `scc` (writes
`herd.scc`/mastitis/treatment) are consumed anywhere. `preg_check` and
`lameness_score` results feed only the task record and a care stamp
(`inspect`/`foot_trim`); no production, treatment or sale decision reads them.

**Fix.** Make the results authoritative: persist a `lamenessScore` on the herd
and feed `livestock-husbandry.ts#lamenessScoreForHerd` / pen remediation
decisions (and a lameness alert); have `preg_check` write a confirmed-pregnancy
state that breeding and culling reads (or refuse `preg_check` on non-breeding
herds).

- **Positive regression:** `lameness_score` result 0.95 raises the herd's
  lameness score and surfaces a treatment/remediation recommendation.
- **Negative regression:** an in-date lameness score keeps the herd's lameness
  state unchanged (idempotent).

## PHH-10 — `allowEarly` is unreachable (Low)

**Finding.** `registry/herd-health.ts:104` passes
`allowEarly: input['allowEarly'] === true`, but `allowEarly` is in neither
`fallbackArgKeysFor('run_herd_diagnostic')` nor `VALIDATION_ARG_KEYS`, so
`validateToolArgs` rejects it (`additionalProperties: false`). The early-run
branch in `runHealthDiagnostic` can never be reached.

**Fix.** Either add `allowEarly` to the `run_herd_diagnostic` schema (and
validation surface) and echo it, or delete the dead branch and document that
diagnostics run only when due.

- **Positive regression (option A):** pass `allowEarly: true` → the diagnostic
  runs and the result echoes `allowEarly`.
- **Negative regression:** pass `allowEarly: false` with an overdue task → still
  refused `TASK_NOT_DUE`.

## PHH-11 — `call_vet` does not stamp the care ledger (Low, still open)

**Finding.** `callVetLivestock` (`src/farmbench/engine/livestock/call-vet.ts`)
clears disease and adds +10 health but never calls `recordCareTask(...,'vet')`,
so `careStatus.lastVetDays` is not refreshed and one of the cheapest vet-visit
side effects is invisible. `husbandry_task task=vet` does stamp the ledger.

**Fix.** Call `recordCareTask(next, herdId, 'vet', state.clock)` after the paid
vet visit succeeds.

- **Positive regression:** after `manage_livestock action=call_vet`,
  `careStatus.lastVetDays` is 0.
- **Negative regression:** a `REPORTABLE_DISEASE_HOLD` or
  `VET_SCRIPT_REQUIRED` refusal does not stamp or charge.

## PHH-12 — Free reschedule bypasses the interval gate (Medium)

**Finding.** `scheduleHealthProgramme` replaces an existing record with
`status: 'scheduled'`, `dueDay: clock.day`, `dueYearIndex: clock.yearIndex`
while keeping `lastDone*` (`herd-health-programme.ts:132-160`). `taskIsDue`
therefore treats a rescheduled task as immediately due, bypassing the published
interval (and `allowEarly`). Combined with `runHealthDiagnostic`'s cash check,
an agent can re-run any diagnostic (and re-vaccinate after 30 days) at will and
be charged each time; the 365-day vaccinate interval is not enforced.

**Fix.** Make reschedule preserve the due gate: either disallow rescheduling a
complete task before `lastDone + interval`, or compute due from `lastDone`
whenever present. Publish a distinct `reschedule` outcome rather than silently
re-opening.

- **Positive regression:** complete `lameness_score` day 1 (30-day interval),
  reschedule it day 5, run day 6 → `TASK_NOT_DUE` (due day 31).
- **Negative regression:** reschedule on day 31 → runs.

## PHH-13 — Programme is economically negative (High)

**Finding.** Published prices produce 38,500–43,200 c/yr per herd for full
programme coverage (or 10,800–11,700 c/yr for the single cheapest task that
reaches 100% coverage — PHH-2). The maximum avoided expected loss on the
opening 48,000 c layer flock is 259 c/yr (0.5 × 0.0108 annual hazard × herd
value). Vaccination only covers `respiratory` (~25% of draws), so its ceiling is
≈130 c/yr against 10,000 c of doses. A profit-maximising agent does not
schedule any preventive task.

**Fix ideas (choose one coherent package):** cut `HEALTH_TASKS` prices by an
order of magnitude; raise the hazard consequence (coverage also scales
mortality/condition, not only new-infection probability); or require programme
coverage as a processor/quality-programme gate (currently coverage touches no
sale path). Until one is chosen, the strategy is dominated by doing nothing.

- **Positive regression:** a reference hazard and reference prices where
  programme cost < avoided expected loss (documented in a calibration test).
- **Negative regression:** no-programme baseline remains strictly cheaper than
  the cheapest full-coverage schedule under the published constants.

## PHH-14 — `'missed'` status and the 12-task cap are unreachable (Low)

**Finding.** `HealthTaskRecord.status` allows `'missed'`
(`state/herd-state.ts:113`), and `observe.ts:757` counts
`task.status === 'missed'`, but no writer ever sets it — `missedTasks` is
always 0. `MAX_HEALTH_TASKS_PER_HERD = 12` cannot be reached with 5 published
kinds and one record per kind, so `RECORD_CAP_EXCEEDED` is dead.

**Fix.** Add a Night task-ageing pass that marks a task `'missed'` after N days
overdue and raises a notice; either reduce the cap to `HEALTH_TASKS` count or
permit multiple tasks per kind (e.g. per-pathogen vaccinations).

- **Positive regression:** an overdue task aged past the grace window becomes
  `'missed'` and `observe.ts` counts it.
- **Negative regression:** a task completed within interval never becomes
  `'missed'`.

## PHH-15 — `husbandry_task task=vaccinate` stores efficacy 1 regardless of cold chain (Low)

**Finding.** `animal-care.ts:627-651` compares a cold-chain roll against
`vaccineEfficacy(state)` and then calls `vaccinateHerd(candidate, pathogen,
clock)` without passing the rolled efficacy. The stored record therefore always
has `efficacy: 1`, so `vaccinationCoverageFor` grants 0.25 per effective dose
even after a degraded cold chain. The programme route passes the true efficacy.

**Fix.** Pass `efficacy` as the fourth argument to `vaccinateHerd` in
`animal-care.ts`, matching `herd-health-programme.ts`.

- **Positive regression:** with efficacy 0.5 and a successful roll, the stored
  vaccination record has `efficacy: 0.5` and contributes 0.125 coverage.
- **Negative regression:** with efficacy 1 the record stays 1 and coverage 0.25.

## PHH-16 — No species or head gate on diagnostics (Low)

**Finding.** `runHealthDiagnostic` accepts any `kind` on any herd with any
`head` (including 0). `scc` only runs its effects for `dairy_cow` (layer flocks
are charged 800c for nothing); `preg_check` is charged on non-breeding herds;
latitude to run diagnostics on an empty herd remains.

**Fix.** Gate at the handler before charging: reject `scc` when
`herd.speciesId !== 'dairy_cow'` and `preg_check` when the herd has no breeding
context, with a specific registered code; require `head > 0` for all
diagnostics.

- **Positive regression:** `scc` on a layer flock → refusal, no ledger posting.
- **Negative regression:** `scc` on a dairy herd → charges and writes SCC.


---

## Implementation status (2026-12-31)

Every open finding in this report has been implemented at the root cause and
verified with targeted tests. No finding is partially implemented or left as
follow-up.

| Id | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| PHH-1 | High | Implemented and verified | `tools/tool-codes.ts`: `TASK_NOT_DUE`, `CERT_REQUIRED`, `REPORTABLE_DISEASE_HOLD`, `DIAGNOSTIC_NOT_APPLICABLE`, `EMPTY_HERD` added to `TOOL_RESULT_CODE_LITERALS` and `DOMAIN_REJECTION_CODES` | `agent-readiness-v6-preventive-herd-health-farmer.test.ts` ("TASK_NOT_DUE and CERT_REQUIRED are known…", repeat-diagnostic and uncertified-worker dispatcher tests assert `session.harnessErrors` is empty) |
| PHH-2 | High | Implemented and verified | `engine/livestock-constants.ts#applicableHealthTaskKinds`, `engine/herd-health-programme.ts#healthProgrammeCoverageDetail/healthProgrammeCoverageForHerd`, `engine/livestock-disease.ts#programmeCoveragePct`; `get_herd_health_status` publishes `missingKinds` | tests: one completed task on a dairy herd → 20 and `healthCoverageRiskFactor` 0.9; all five complete → 100 and 0.5 |
| PHH-3 | Medium | Implemented and verified | `tools/registry/herd-health.ts` uses per-herd `healthProgrammeCoverageDetail`; `healthProgrammeCoverage` returns 0 when nothing is scheduled | tests: unscheduled herd reports `coveragePct: 0` with `missingKinds: ['vaccinate','fec']`; two-herd farm reports H-001 50 / H-SECOND 0 |
| PHH-4 | — | Re-verified resolved | `tools/registry/herd-health.ts` (`routineOperatorSkill`, `ignoredArgs`) | test: supplied `operatorSkill` echoed in `ignoredArgs` |
| PHH-5 | Medium | Implemented and verified | `engine/herd-health-programme.ts#scheduleHealthProgramme` accepts/validates/stores `pathogen`; `runHealthDiagnostic` resolves and uses it; `state/herd-state.ts#HealthTaskRecord.pathogen`; `tools/input-schema-fallbacks.ts` admits `pathogen` | tests: `pathogen:'enteric'` stored and written to `herd.vaccinations`; `vaccinationCoverageFor(...,'enteric',...)` 0.25; unknown pathogen → `VALIDATION_ERROR`; non-vaccination echo in `ignoredArgs` |
| PHH-6 | — | Re-verified resolved | `engine/herd-health-programme.ts#taskIsDue` | existing `herd-health-programme.test.ts` and PHH-6 test |
| PHH-7 | Medium | Implemented and verified | `engine/herd-work.ts#restockVaccine` + `tools/registry/herd-work.ts` `action=restock_vaccine` (recovery path) | test `PHH-7`: `restock_vaccine` clears 3 excursions to 0; `herd-work-v6.test.ts` (17 pass) |
| PHH-8 | Low | Implemented and verified | `engine/observe.ts`, `tools/registry/foundation.ts`, `tools/registry/herd-work.ts` publish `fridgeMaterialized`; `runHealthDiagnostic` no longer materialises a synthetic fridge seam | tests: `get_herd_status` fridge `materialized:false`; a first vaccination leaves `extendedSystems.herdWork` undefined |
| PHH-9 | Medium | Implemented and verified | `engine/herd-health-programme.ts` persists `lamenessScore`/`pregnancyCheck`; `engine/livestock-husbandry.ts#lamenessScoreForHerd` reads the in-date score; `engine/livestock-cohorts.ts#cullClassForHerd` reads `pregnancyCheck` | tests: lameness score ≥ cull score → `lame_ewe`; pregnancy check stored and open result → `open_cow`; idempotent re-read |
| PHH-10 | Low | Implemented and verified | `tools/input-schema-fallbacks.ts` admits/boolean-types `allowEarly`; handler passes it; engine echoes `allowEarly` | test: `validateToolArgs` ok, early run OK with echo, `allowEarly:false` still `TASK_NOT_DUE` |
| PHH-11 | Low | Implemented and verified | `engine/livestock/call-vet.ts` calls `recordCareTask(...,'vet',...)` after the paid visit | test: `careStatus(herd).lastVetDays === 0` after `manage_livestock action=call_vet` |
| PHH-12 | Medium | Implemented and verified | `engine/herd-health-programme.ts#scheduleHealthProgramme` preserves the due gate for an early complete-task reschedule and returns `outcome: 'scheduled' | 'rescheduled'` | tests: reschedule day 5 after day-1 completion → day-6 run `TASK_NOT_DUE`; reschedule after interval → OK |
| PHH-13 | High | Implemented and verified | `engine/herd-health-programme.ts#HEALTH_TASKS` prices cut ~10× (250/180/90/120/80); `engine/livestock-constants.ts#PREVENTIVE_HEALTH_PREMIUM_PCT` (3%) + `preventiveProgrammePremiumMultiplier`; `tools/livestock/registry-livestock-sales.ts` applies the coverage-scaled premium to product settlement | calibration test: full-programme annual cost (~4,143c) < 3% premium benefit on opening layer flock (~8,760c); coverage scales the multiplier. Behaviour change: programme becomes positively priced. |
| PHH-14 | Low | Implemented and verified | `engine/herd-health-programme.ts#MAX_HEALTH_TASKS_PER_HERD` = 5, `ageHealthProgrammeTasksNight` wired into `engine/labor-system.ts#runNightDomainPasses` | tests: 60-day-overdue task → `missed`; cap = 5 |
| PHH-15 | Low | Re-verified resolved | `tools/registry/animal-care.ts` already passes `efficacy` to `vaccinateHerd` | test: cold-chain efficacy 0.5 stored on the vaccination record |
| PHH-16 | Low | Implemented and verified | `engine/herd-health-programme.ts#runHealthDiagnostic` gates `head <= 0` (`EMPTY_HERD`), `scc` to `dairy_cow`, `preg_check` to breeding species (`DIAGNOSTIC_NOT_APPLICABLE`) before charging | tests: `scc` on layers refused with no ledger change; `preg_check` on layers refused; zero-head `EMPTY_HERD`; `scc` on dairy charges and writes SCC |

### Intentional behaviour changes

- Programme coverage now scores the species-applicable published task set, not
  the scheduled subset. Stale tests that assumed one task buys 100% coverage
  were corrected to the new contract.
- `preg_check` and `scc` are refused on species where they are inert; the
  earlier layer-flock programme paths in tests were moved to species-appropriate
  tasks.
- Vaccine programme costs were cut ~10× and a 3% full-coverage processor
  premium was added so the strategy is economically viable rather than
  dominated by doing nothing.
