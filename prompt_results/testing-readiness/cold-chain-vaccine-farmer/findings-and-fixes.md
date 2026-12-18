# Findings and fixes — cold-chain vaccine farmer

Ranked by severity. Evidence labels: **source-verified**, **runtime-probed**,
**committed-artifact**, **historical**. Runtime probes used `--seed 1` through
`bun src/farmbench/cli.ts play` and `bun -e`; no test suite was run.

---

## CC-1 (High) — a failed cold-chain vaccination still marks the task complete and keeps programme coverage

- **Evidence:** source-verified + runtime-probed.
- **Where:** `runHealthDiagnostic`
  (`src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`, 273-286 writes
  `status:'complete'`, `lastDoneYearIndex/Day`, `result`; 344-361 decides `effective` and
  records the care task anyway). Consumed by `programmeCoveragePct`
  (`src/farmbench/engine/livestock-disease.ts#programmeCoveragePct`, 167-180) and
  `healthCoverageRiskFactor` inside `advanceHerdDisease` (283-294); readout via
  `healthProgrammeCoverage` (`herd-health-programme.ts:486-497`).
- **What happened at runtime:** 11 outage nights → efficacy 0; `run_herd_diagnostic vaccinate`
  returned `vaccineEffective: false`; the task was persisted `complete` with `result: 1`,
  `due: []`, `coveragePct: 100`; the `vaccinate` care task added +1 health and a vet-day stamp.
- **Why it matters:** the prompt's item 2 requires a failed roll to leave "no vaccination
  record and no coverage flag". The task record *is* a persisted coverage flag: the disease
  path halves the annual hazard (`healthCoverageRiskFactor(100) = 0.5`) for 365 days, the
  overdue alert is suppressed, and the agent can claim the herd is covered. A failed dose is
  economically worth more than a successful dose's 0.25 coverage.
- **Fix:** when `effective` is false, persist the task as `status: 'scheduled'` (or a new
  `failed` status) with no `lastDone` stamp, do not call `recordCareTask('vaccinate')`, and make
  `programmeCoveragePct` count a `vaccinate` task only if a matching vaccination record exists
  on/after `lastDoneDay`. Add a livestock invariant: a complete `vaccinate` task implies a
  vaccination record for the same herd within `HEALTH_TASKS.vaccinate.intervalDays`.
- **Regression scenario:** positive — an effective dose still writes the record, completes the
  task and grants 0.25 coverage. Negative — at efficacy 0 the task stays scheduled, coverage
  stays 0, `healthCoverageRiskFactor` stays 1, and a retry is due immediately.

---

## CC-2 (Medium) — the persisted vaccination `result` is an independent 85% draw, not the cold-chain outcome

- **Evidence:** source-verified + runtime-probed.
- **Where:** `herd-health-programme.ts:268-279` (`result = draw < 0.85 ? 1 : 0` for
  non-diagnostic tasks, computed before the cold-chain roll at 331-345 and stored on the task).
- **Why it matters:** the runtime probe persisted `result: 1` while the same call reported
  `vaccineEffective: false`. `get_herd_health_status` publishes `result` but not
  `vaccineEffective`, so an agent reading status sees a successful vaccination that never
  happened.
- **Fix:** derive the persisted result from the cold-chain outcome (`effective ? 1 : 0`, or a
  separate `coldChainEfficacy` field) and publish efficacy/effectiveness in
  `get_herd_health_status`.
- **Regression scenario:** positive — an effective dose persists result 1. Negative — an
  ineffective dose persists result 0 (or `coldChainEfficacy: 0`) and the status readout shows
  it.

---

## CC-3 (Medium) — `get_herd_health_status.coveragePct` is a farm-wide number that reads 100 on an empty programme and is not the disease-path coverage

- **Evidence:** source-verified.
- **Where:** `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` (160) calls
  `healthProgrammeCoverage` (`herd-health-programme.ts:486-497`), which returns 100 when
  `total === 0` and aggregates all herds. The disease path instead uses per-herd
  `programmeCoveragePct` (`livestock-disease.ts:167-180`), returning `null` for no tasks.
  `lat.md/livestock-systems.md` line 149 claims this coverage is the one consumed by the
  disease path; the code does not support that.
- **Why it matters:** an agent that never scheduled anything reads `coveragePct: 100` and can
  claim full preventive coverage; with several herds the number describes none of them.
- **Fix:** publish per-herd coverage, return `null`/0 with an explicit `noProgramme: true` for
  an empty programme, and correct the lat.md sentence.
- **Regression scenario:** positive — one complete in-date task on the only herd reports 100.
  Negative — an empty programme reports `noProgramme` rather than 100.

---

## CC-4 (Low) — `advanceHerdWorkNight` silently swallows a non-ok fridge result

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` (617-630):
  `return result.ok ? result.state : state`.
- **Why it matters:** today `checkVaccineFridge` always returns `ok: true`, so this is dead, but
  any future rejecting branch would lose the excursion with no notice.
- **Fix:** throw a `HarnessError` or record a bounded warning notice on the non-ok branch.
- **Regression scenario:** positive — a forced non-ok result surfaces a notice instead of
  silently keeping the old fridge state.

---

## CC-5 (Low) — `nextDueDay` loses the year and can report a past day

- **Evidence:** source-verified.
- **Where:** `herd-health-programme.ts:244-256` and `taskIsDue` (421-444):
  `Math.min(365, (lastOrdinal + intervalDays) % 365) || 365`.
- **Why it matters:** for a task completed in year 0 day 350 with a 365-day interval the ordinal
  is 715, `715 % 365 = 350`, so the readout says day 350 - in the past - instead of year 1
  day 350. An agent can be misled into thinking the task is overdue immediately.
- **Fix:** return an absolute ordinal or `{yearIndex, day}` (e.g. `Math.floor(x/365)` and
  `(x % 365) + 1`).
- **Regression scenario:** positive — the reported next due equals `lastDone + interval` as an
  absolute day. Negative — a same-year task still reports the correct day.

---

## CC-6 (Low) — a second vaccination inside the 30-day interval silently does nothing while charging

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/livestock-disease.ts#vaccinateHerd` (369-376) returns the
  herd unchanged on `recentlyDosed`; `runHealthDiagnostic` has already charged 2,500 cents and
  marked the task complete (358-378).
- **Why it matters:** the agent pays and sees `OK`, but no dose is added.
- **Fix:** check the interval before charging (or return `ALREADY_VACCINATED` with the next
  eligible day), and do not reset the task's due date on a skipped dose.
- **Regression scenario:** positive — the first dose writes a record. Negative — a second dose
  within 30 days returns `ALREADY_VACCINATED`, charges nothing and leaves the task due.

---

## CC-7 (Low) — vaccination records carry no cold-chain stamp and no invariant ties records to fridge state

- **Evidence:** source-verified.
- **Where:** record shape in `livestock-disease.ts:377-388`; validation
  `invariants-livestock.ts:28-51`; fridge validation `invariants-extra.ts:1043-1090`.
- **Why it matters:** a record with efficacy 1 written during a 10-excursion outage is
  indistinguishable from an honest one, so the invariant cannot reject it.
- **Fix:** stamp `coldChainEfficacy`/`fridgeExcursions` on the record and assert
  `efficacy <= max(0, 1 - fridgeExcursions * 0.1)` for the stamp day (legacy records marked
  absent).
- **Regression scenario:** positive — an honest dose passes. Negative — a forged record with
  efficacy 1 under 10 excursions fails at the phase boundary.

---

## CC-8 (Low) — no recovery path for the excursion counter or efficacy

- **Evidence:** source-verified.
- **Where:** `herd-work.ts:592-614` (powered branch resets temperature but never excursions);
  `vaccine-efficacy.ts:6-9` (monotonic decay).
- **Why it matters:** one long outage permanently zeroes efficacy for the rest of the run, even
  after power returns or the generator is repaired. There is no restock/repair action that
  restores the cold chain.
- **Fix:** add a paid fridge service/restock action that resets excursions (or decays them), or
  document the permanence as intended.
- **Regression scenario:** positive — servicing the fridge restores efficacy. Negative — the
  excursion count still never decreases without service.

---

## CC-9 (Info) — the live disease tick never passes `vaccineEfficacy`

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/livestock-tick.ts:1139-1169` passes neither
  `coveragePct` nor `vaccineEfficacy`, although `advanceHerdDisease` accepts both
  (`livestock-disease.ts:201-204`).
- **Why it matters:** not a bug today (the stored record efficacy is the intended path), but it
  means the fridge number and the disease multiplier are only indirectly connected; a future
  change to the record shape would silently disconnect them.
- **Fix:** document the intended single path, or pass the fridge efficacy explicitly and use it
  only as the stored-record fallback.

---

## Confirmed-strong behaviours

- Efficacy is derived from persisted excursions and reaches exactly zero at ten
  (runtime: 0.8 at two, 0 at ten).
- The Night caller owns the excursion count, enforces the 9 °C threshold and reads generator
  power; a powered fridge never counts an excursion.
- A failed roll writes no vaccination record, and record-based coverage stays zero.
- The herd-work invariant bounds fridge temperature and rejects negative excursions.
