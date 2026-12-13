# Findings and fixes

Seven findings: **0 Critical · 0 High · 2 Medium · 5 Low**. Every entry names an exact source symbol
and a positive and negative regression scenario. No source, test, catalog, config or `lat.md` file
was modified by this audit.

## OWN-01 (Medium) — The owner is not a `WorkerState`

- Evidence: owner-only farms have no `labour` (`src/farmbench/engine/scenario.ts`; `labor-system.ts:638-659`);
  `assertOrgHierarchy` rejects any employed worker with id `W-owner` (`delegation.ts:146-153`,
  invoked `state/invariants-extra.ts:664`); owner hours/fatigue live in
  `extendedSystems.wellbeing` (`labor-system.ts:396-446`); `workerAvailable` (`labor.ts:465-476`)
  therefore never governs the owner.
- Impact: the contract's WorkerState-based gates (owner band record, availability, injury/illness,
  time off, per-operator shift seam, skill factor) do not apply. Hours and fatigue are covered by an
  equivalent wellbeing path, but the model is split across two representations.
- Fix: either document the synthetic-owner representation as the authority and remove
  WorkerState expectations from the contract, or add a read-only projected `WorkerState` view
  (`ownerProjection(state)`) so status/availability consumers see one shape without persisting an
  owner record that the invariant forbids.
- Positive regression: a status read reports the owner's hours, fatigue band, availability and span
  from one projection that agrees with `wellbeing`.
- Negative regression: `hire_worker {workerId:'W-owner'}` still returns `WORKER_ID_RESERVED` and the
  org invariant still rejects a persisted owner worker.

## OWN-02 (Medium) — Owner night work is not penalised and the fatigue model differs from hired hands

- Evidence: `advanceOwnerWellbeing` supports `nightHours` (`wellbeing-system.ts:71`,
  `104-121`) but the only caller omits it (`labor-system.ts:423-428`); the Night branch ignores
  `hoursByOperator` and resets `workedHoursToday` (`labor-system.ts:409-446`); hired hands track
  `nightWorkExposure`/recovery (`tools/registry/labor.ts:1391-1397`). Recovery differs (−18 rest day
  and −2 natural decay vs −12 per night, `wellbeing-system.ts:91-121` vs `labor.ts:336-339`).
- Impact: an owner can run Night orders up to the 18 h overtime band without the +4/h night-hour
  fatigue or sleep-debt term, while hired hands carry explicit night exposure.
- Fix: pass `nightHours` (hours booked while `clock.phase === 'night'`) into
  `advanceOwnerWellbeingTick`, and add the night order hours to the consumed total before reset;
  document or align the two fatigue models.
- Positive regression: an owner working a 4 h Night order shows higher next-day fatigue than the
  same hours worked by day.
- Negative regression: a zero-hour Night leaves fatigue unchanged apart from natural decay.

## OWN-03 (Low) — Hire cap conflates total headcount with the owner's span

- Evidence: `hire_worker` rejects when employed workers ≥ `OWNER_SPAN_OF_CONTROL` (`tools/registry/labor.ts:330-341`),
  while owner direct reports are computed separately (`delegation.ts:94-105`).
- Fix: cap `directReports(state, ORG_OWNER_ID)` for owner span and keep a separate total-headcount
  cap (or reuse one published constant explicitly).
- Positive regression: with a foreman and 5 hands under it, the owner can still hire up to the
  published total cap.
- Negative regression: assigning an 11th direct report to the owner still fails with
  `SPAN_EXCEEDED`.

## OWN-04 (Low) — `workerSkillFactor` is always neutral for the owner

- Evidence: `workerSkillFactor` (`workforce.ts:1158-1185`) returns 1 when the id is not found;
  the owner is not in `labour.workers`.
- Fix: give the owner a published skill/performance basis (or document the neutral factor) so
  owner-operated grading is not silently treated as average.
- Positive regression: an exhausted owner grading a harvest shows a fatigue debit like a hired hand.
- Negative regression: a rested owner settles identically to today's neutral factor.

## OWN-05 (Low) — Two cap authorities and a bypassed daily seam for the owner

- Evidence: activation rejects > 12 h (`registry-work-order-activation.ts:297-320`); Night binding
  allows up to 18 h (`scheduler/index.ts:1904-1928`); `recordOperatorHoursWorked` skips `W-owner`
  (`labor.ts:562-570`), so `withinOperatorDailyShiftCap` cannot see owner order hours.
- Fix: route owner order hours through `wellbeing.workedHoursToday` at booking time (or publish the
  day/night caps as one explicit overtime policy) and document the seam exemption.
- Positive regression: a day with 10 owner hours rejects a further 4 h binding with
  `OWNER_HOURS_EXCEEDED`; a Night binding at 10 h still fits the 18 h band.
- Negative regression: a hired operator's seam behavior is unchanged.

## OWN-06 (Low) — The no-wage guarantee is caller-side only

- Evidence: `settleWorkerPay` has no owner check (`labor.ts:364-406`); the Night branch
  (`labor-system.ts:709-720`) is the only skip. `fire_worker`'s `W-owner` guard
  (`tools/registry/labor.ts:1077`) is unreachable because the owner is never in `labour.workers`
  (the earlier `index < 0` returns `UNKNOWN_WORKER`).
- Fix: add an explicit `worker.id === ORG_OWNER_ID` short-circuit in `settleWorkerPay` and remove or
  reorder the dead `fire_worker` guard.
- Positive regression: calling `settleWorkerPay` with an id `W-owner` record returns zero pay.
- Negative regression: a hired worker still settles accrued wages once.

## OWN-07 (Low) — Stale symbol citations

- Evidence: `ownerCapacityMultiplier` does not exist; the live symbol is
  `fatigueCapacityMultiplier` (`scheduler/capacity.ts:111-129`). `dailyLaborCycle`
  (`labor-system.ts:172-205`) is exported but only called inside `labor-system.ts`.
- Fix: update the contract/docs to the current symbol names; inline or test-cover
  `dailyLaborCycle` if it is not part of the public engine surface.
- Positive regression: documentation references resolve (`lat check` passes).
- Negative regression: the capacity multiplier behavior is unchanged.
