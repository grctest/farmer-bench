# Findings and fixes - preventive herd-health farmer

Ranked. Every finding is source-verified. No runtime probe was run.

## Summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 3 |

---

## PHH-A

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`
  (lines 275-281, 323-356)
- **Why:** when a `vaccinate` diagnostic is due and cold-chain efficacy makes `coldChainRoll <
  efficacy` false, the task is still marked `status: 'complete'` with `lastDoneYearIndex/Day = now`
  and the full 2500-cent veterinary charge posts, but `vaccinateHerd` is never called. Because
  `taskIsDue` schedules a completed task off `lastDone + intervalDays` (365 for `vaccinate`), the
  herd stays unprotected for a full year and the agent is charged anyway. The response does expose
  `vaccineEffective: false`, so the failure is visible, but the only retry is the undocumented-in-
  schema `allowEarly: true`.
- **Re-verified:** `herd-health-programme.ts:275-281` (task stamped complete), `:323-356` (cold-chain
  roll and conditional `vaccinateHerd`), `:364-380` (unconditional 2500-cent veterinary charge)
  (source-verified).
- **Exact fix:** in `runHealthDiagnostic`, when `kind === 'vaccinate'` and `effective === false`, do
  not advance `lastDoneYearIndex/Day` for the task (keep the prior due date) or set status back to
  `'scheduled'`, and skip or post a reduced charge; alternatively surface `nextRetryDay` in the
  result `data`.
- **Positive regression:** seed a farm with one fridge excursion (efficacy 0.9) and a forced
  cold-chain roll above 0.9; assert the vaccination task remains due within 1 day, the herd has no
  new vaccination record, and the charge is either absent or clearly marked as a failed dose.
- **Negative regression:** with efficacy 1.0 and a roll below 1.0, assert the task completes, a
  vaccination record exists, and exactly one 2500-cent veterinary entry posts.

---

## PHH-B

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (call at 1103-1131) ->
  `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`
- **Why:** `advanceHerdDisease` accepts optional `coveragePct` and `vaccineEfficacy` (documented as
  fed from `healthProgrammeCoverage` / cold chain), but the only live caller passes neither. The
  engine therefore falls back to per-herd `programmeCoveragePct` (`livestock-disease.ts:283`) and
  stored record efficacy, while `get_herd_health_status` reports the farm-wide
  `healthProgrammeCoverage`. The agent is shown one coverage number and the risk model uses another;
  cold-chain efficacy is likewise display-only after administration.
- **Re-verified:** `livestock-tick.ts:1102-1132` passes neither optional input;
  `livestock-disease.ts:277-285` falls back to stored-dose coverage and
  `programmeCoveragePct(herd)` (source-verified).
- **Exact fix:** pass `coveragePct: healthProgrammeCoverage(state)` and
  `vaccineEfficacy: vaccineEfficacy(state)` (or a deliberate per-herd value) into the
  `advanceHerdDisease` call in `livestock-tick.ts`, or remove the unused optional inputs and have
  the read tool report the same per-herd value the engine uses.
- **Improved fix:** do **not** pass `vaccineEfficacy` as written. `vaccinationCoverageFor`
  (`livestock-disease.ts:97-123`) treats the 4th argument as an **override** (`:116-121`): it
  discards the per-record stored efficacies that PHH-E's fix starts writing and returns
  `min(1, doses*0.25) * override`. Applied alone, this fix would silently undo PHH-E. Pass
  `coveragePct: healthProgrammeCoverage(state)` only, or change `vaccinationCoverageFor` so an
  override multiplies the stored coverage (`min(1, stored) * override`) instead of replacing it.
  Regression added: with a stored 0.5-efficacy dose and current cold chain 1.0, the risk model
  must still use 0.125, not 0.25.
- **Positive regression:** construct two herds with identical seed where farm-wide coverage is 100
  but one herd has no tasks; assert the read tool and the disease risk use the same coverage value.
- **Negative regression:** with a farm-wide coverage of 0 and a herd with a complete programme,
  assert infection probability matches whichever value is documented as authoritative.

---

## PHH-C

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` (592-594),
  `src/farmbench/engine/herd-work.ts#herdWorkFor` (105-116)
- **Why:** on a powered farm with no `herdWork` seam, `advanceHerdWorkNight` returns state unchanged,
  and `herdWorkFor` synthesizes `fridgeTempC: 4, fridgeExcursions: 0`. A programme-only farm that
  never mustered therefore reports a perfect cold chain and efficacy 1.0 without materializing any
  tracked fridge. (Prior PHH-8.)
- **Re-verified:** `herd-work.ts:592-594` (powered farm with no seam returns unchanged),
  `:105-116` (`herdWorkFor` synthesizes 4 C / 0 excursions), `:560-581` (real check)
  (source-verified).
- **Exact fix:** materialize the seam on first read or first vaccination (as `runHealthDiagnostic`
  already does for vaccination, `herd-health-programme.ts:324-332`) so `fridgeTempC` reflects the
  real Night check.
- **Improved fix:** the cited precedent is weaker than stated: `herd-health-programme.ts:324-332`
  materializes the seam from `herdWorkFor(state)`, i.e. with the same synthetic 4 C / 0 excursions,
  so "materialize on first read" alone would preserve the hidden perfect cold chain. Remove the
  early return at `herd-work.ts:592-594` (or call `checkVaccineFridge` once when the seam is
  absent) so the first Night writes a real temperature and excursion count; keep the read-only
  `herdWorkFor` fallback for pure reads. Regression: a powered farm that never musters must not
  report `fridgeExcursions: 0` with efficacy 1.0 before its first Night has run.
- **Positive regression:** powered farm, no prior herd work, run one Night; assert
  `extendedSystems.herdWork` exists with a temperature from `checkVaccineFridge`.
- **Negative regression:** powered farm with a healthy fridge; assert efficacy stays 1.0 and no
  excursion alert fires.

---

## PHH-D

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` (22-98)
- **Why:** the vet route clears disease, raises health by 10, and posts an 8000-cent (x reputation)
  fee, but never calls `recordCareTask`, so the care ledger, duty coverage, and `herdIsNeglected`
  do not reflect the visit. (Prior PHH-11.)
- **Re-verified:** `call-vet.ts:22-98` posts the fee at `:60-68`, updates the herd at `:69-73`, and
  never touches the care ledger (source-verified).
- **Exact fix:** call `recordCareTask(next, herdId, 'vet', state.clock)` before returning, and carry
  the resulting state into the result.
- **Improved fix:** `recordCareTask` does not reject a repeat call; it only suppresses the record
  and heal (`care.ts:534-538`, `:579-590`). The proposed negative regression ("second call in the
  same tick is rejected") would therefore fail: the second `call_vet` still passes the handler's
  own checks and posts another 8000-cent fee. Add
  `careTaskClaimedThisTick(herd, 'vet', state.clock)` as a rejection *before* the fee is posted
  (return a specific code with an enabling tool), and apply the care stamp to the state returned by
  `adjustReputation`. Also note `recordCareTask` adds the `vet` spec's `healthDelta` (+5,
  `care.ts:121-127`) on top of the handler's own +10, so the combined heal must stay clamped at 100
  or the handler should drop its manual bump.
- **Positive regression:** call `call_vet`, then assert `careStatus` shows a `vet` claim for the
  current tick and `herdIsNeglected` is false.
- **Negative regression:** call `call_vet` twice in the same tick; assert the second is rejected by
  the care claim guard rather than double-charging.

---

## PHH-E

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/animal-care.ts` (610-620) ->
  `src/farmbench/engine/livestock-disease.ts#vaccinateHerd` (361-388)
- **Why:** the care route computes `effective = coldChainRoll < efficacy` but calls
  `vaccinateHerd(candidate, pathogen, clock)` with no efficacy argument, so the stored record gets
  the default `efficacy = 1`. Ongoing `vaccinationCoverageFor` then trusts a full-efficacy dose even
  when the cold chain was degraded. The programme route passes efficacy correctly
  (`herd-health-programme.ts:349-354`), so the two routes disagree.
- **Re-verified:** `animal-care.ts:596-623` computes `effective` from `vaccineEfficacy` but calls
  `vaccinateHerd(candidate, pathogen, state.clock)` with no efficacy; `livestock-disease.ts:361-388`
  defaults the stored efficacy to 1 (source-verified).
- **Exact fix:** pass `efficacy` as the fourth argument at `animal-care.ts:615-619`.
- **Positive regression:** with efficacy 0.5 and a roll of 0.4, assert the stored vaccination record
  has efficacy 0.5 and `vaccinationCoverageFor` returns 0.125 for one dose.
- **Negative regression:** with efficacy 1.0, assert the stored record has efficacy 1 and coverage
  0.25.
- **Scope note:** the two routes also draw the cold-chain roll from different RNG streams - the care
  route uses the `livestock` stream (`animal-care.ts:601-607`) while the programme route uses
  `health.treatment` (`herd-health-programme.ts:334-345`) - so the same herd on the same day can
  get opposite effective/ineffective outcomes from the two routes. That is a separate consistency
  question; this fix only makes the stored record honest about whichever roll was used.

---

## New findings (enhancement pass)

## NEW-01

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`
  (`:348-354`, `:364-380`); `src/farmbench/engine/livestock-disease.ts#vaccinateHerd`
  (`:369-376`).
- **Why:** even when the cold chain is fine, `vaccinateHerd` silently refuses a dose given within
  `VACCINATION_MIN_INTERVAL_DAYS = 30` of a live matching record ("recently dosed"), returning the
  herd unchanged. `runHealthDiagnostic` ignores whether the herd changed: it still marks the task
  `complete` with `lastDone* = now` and posts the full 2500-cent veterinary charge. The public
  paths reach it easily: `schedule_health_programme` is free and resets `dueDay` to today
  (`:126-131`), and `run_herd_diagnostic` accepts `allowEarly: true` (`:246`). The agent pays again
  and is told the task is complete while no new immunity exists.
- **Exact fix:** have `vaccinateHerd` report whether it wrote a record (or compare
  `updatedHerd.vaccinations?.length` before/after); when no dose was written, return a specific
  code such as `VACCINATION_TOO_RECENT` with the prior dose date and skip both the completion stamp
  and the charge. Apply the same pre-charge guard to the care route's `vaccinate` task
  (`animal-care.ts:596-623`), which charges 5000 cents regardless of whether `vaccinateHerd`
  actually wrote a dose.
- **Positive regression:** vaccinate on day 10, reschedule and run `kind=vaccinate` again on day 20;
  assert a rejection code with the prior dose date, no second 2500-cent entry, and the task still
  due.
- **Negative regression:** on day 45 (past the 30-day window) the same call records a second dose
  and posts exactly one charge.

## NEW-02

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/herd-work.ts#checkVaccineFridge` (`:577`) and
  `#advanceHerdWorkNight` (`:584-597`); `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy`
  (`:6-9`); `src/farmbench/tools/registry/herd-work.ts` (`:129-241`, no fridge action).
- **Why:** `fridgeExcursions` is only ever incremented (grep: the sole writer is `:577`; the only
  other occurrences are the default 0, two readouts and the invariant). Efficacy is
  `max(0, 1 - excursions*0.1)`, so after 10 cumulative excursion-nights every future vaccination
  is guaranteed ineffective, and there is no tool, Night rule or state transition that replaces
  the fridge, discards spoiled vaccine or resets the count. Power restoration cools the fridge but
  does not restore efficacy, so "recovery after power returns" is only half implemented. An outage
  warms 4 -> 8 -> 12 -> 16 -> 20 C, so from the second night on every night adds an excursion; a few
  long outages can permanently kill the persona's core edge.
- **Exact fix:** add an explicit recovery path - e.g. a `manage_herd_work action=service_fridge`
  (or an automatic reset when powered temperature is back in band for N nights) that clears
  `fridgeExcursions`, charges a service cost and posts it through the ledger - and expose the
  remaining excursion budget in `status`.
- **Positive regression:** with 3 excursions (efficacy 0.7), service the fridge; assert
  `fridgeExcursions: 0`, efficacy 1.0, one ledger charge, and the alert clears.
- **Negative regression:** during an unpowered outage the count still grows and servicing without
  power is rejected rather than resetting the count.

## NEW-03

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`
  (`:247-258`), surfaced by `src/farmbench/tools/registry/herd-health.ts` (`:125-127`).
- **Why:** `nextDueDay` is computed as `Math.min(365, (lastOrdinal + intervalDays) % 365) || 365`.
  The modulo is fine as a day-of-year, but it discards the year: a task due on day 45 of the next
  crop year is reported as `nextDueDay: 45`, indistinguishable from a past day 45 in the current
  year. `TASK_NOT_DUE` is the only retry signal the schema gives the agent (there is no
  `nextDueYearIndex`), so the agent can be pointed at a date that already passed.
- **Exact fix:** return the absolute ordinal or both `nextDueYearIndex` and `nextDueDay` (day
  1..365) using the same `absoluteDay` arithmetic as `taskIsDue`, and keep `nextDueDay` for
  compatibility only when the due date is in the current year.
- **Positive regression:** on day 360 of year 0, a 60-day task last done on day 355 reports
  year 1 / day 50 (not day 50 of year 0).
- **Negative regression:** a task due later in the current year still reports the exact same day as
  today's arithmetic.

---

## Enhancement pass summary

| Finding | Disposition | Notes |
|---------|-------------|-------|
| PHH-A | Confirmed | Re-verified at `herd-health-programme.ts:275-281`, `:323-356`, `:364-380`; fix valid as written. |
| PHH-B | Confirmed | Re-verified at `livestock-tick.ts:1102-1132`; fix needs improvement (efficacy override would undo PHH-E). |
| PHH-C | Confirmed | Re-verified at `herd-work.ts:105-116`, `:560-581`, `:592-594`; fix needs improvement (cited precedent also synthetic). |
| PHH-D | Confirmed | Re-verified at `call-vet.ts:22-98`; fix needs improvement (care helper does not reject a second call before charging). |
| PHH-E | Confirmed | Re-verified at `animal-care.ts:596-623`; fix valid as written. |
| NEW-01 | New | Duplicate-dose charge (Medium). |
| NEW-02 | New | No cold-chain recovery path (Medium). |
| NEW-03 | New | `nextDueDay` loses the year (Low). |

Counts: 5 confirmed, 0 corrected, 0 invalidated, 3 new. Enhanced totals: Medium 4, Low 4, High 0,
Critical 0. No runtime was re-probed; every claim above is source-verified.
