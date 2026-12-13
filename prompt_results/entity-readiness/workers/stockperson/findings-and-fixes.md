# Findings and fixes - stockperson specialty

All findings **source-verified** (seed 42, current ruleset, canonical opening, 365-day horizon; no
runtime probe). Summary: **0 Critical · 1 High · 4 Medium · 4 Low**.

---

## STK-01 (High) - Night duty rounds bypass care-task cost and domain settlement

- Evidence: [[src/farmbench/engine/workforce.ts#advanceStandingDuties]] records care at line 730
  without posting `CARE_TASK_SPECS[duty.task].costCents`; the manual [[src/farmbench/engine/workforce.ts#runDutyRound]]
  posts it (517-529). `recordCareTask` applies the health delta but no cash
  ([[src/farmbench/engine/care.ts#recordCareTask]] 582-592). `husbandry_task` additionally runs
  vaccination cold chain, diagnostics, wool clip and disposal (animal-care.ts:588-760).
- Impact: a daily `vet` duty gains +5 health for wages only (no 15,000 c); `vaccinate` gains health
  with no fee, cold chain or immunity; `dispose` stamps a disposal with no carcass removal.
- Fix: extract `completeCareDuty(state, duty, workerId, clock, seed)` in
  `src/farmbench/engine/workforce.ts`, call it from both `runDutyRound` and
  `advanceStandingDuties`, post `spec.costCents` through `CARE_EXPENSE_ACCOUNTS[duty.task]`, and
  delegate herd effects to the same authorities as `husbandry_task`. Refuse with
  `INSUFFICIENT_FUNDS` when cash is short.
- Positive regression: a `vet` duty with 20,000 c cash debits veterinary 15,000 once and raises
  health 5. Negative regression: with 0 c cash no `present` completion is recorded and no health
  is credited.

## STK-02 (Medium) - Specialty persists on the seam, not `WorkerState`, and is role-free

- Evidence: [[src/farmbench/engine/state/foundation-seams.ts#WorkerSeamState]] (376-451);
  [[src/farmbench/engine/workforce.ts#setWorkerSpecialty]] checks only employment, id and skill
  (959-980); `WorkerRole` has no stockperson (labour-management.ts:124-130).
- Impact: the audited field is not on `WorkerState`, and any role at 1,500-1,700 c/hr can hold it.
- Fix: add a `SPECIALTY_ALLOWED_ROLES` check admitting `stockperson` only for `livestock` (or
  document the seam as canonical), and a `WorkerState` alias if the contract requires it.
- Positive regression: a `field` hand is refused `ROLE_INCOMPATIBLE`. Negative regression: a
  `livestock` hand at 0.5 succeeds.

## STK-03 (Medium) - Duties cannot be cancelled and a departed assignee no-shows forever

- Evidence: `manage_workforce` has no cancel action (registry/workforce.ts:30-285);
  `setStandingDuty` only replaces (workforce.ts:312-390); a blocked assignee logs
  `DUTY_UNAVAILABLE` plus `no_show` (689-720); observation lists only employed workers
  (observe-views.ts:3934).
- Fix: add `action: 'cancel'` backed by `removeStandingDuty(state, dutyId)` in
  `src/farmbench/engine/workforce.ts`, and rotate to the next assignee when the current one is
  unavailable.
- Positive regression: a two-assignee duty completes under the second after the first is fired.
  Negative regression: cancelling an unknown id returns `NOT_FOUND` unchanged.

## STK-04 (Medium) - Several stockperson duties bind no worker

- Evidence: `track_condition` (BCS, animal-care.ts:904-950), `dip_footbath`
  (animal-care.ts:1853-1900), `quarantine_herd` (registry-livestock-sales.ts:1726-1766) and
  `manage_livestock action:movement` (registry-livestock-followups.ts:150-240) take no operator,
  charge no crew hours and never require the specialty. `dispose` is not in
  [[src/farmbench/engine/workforce.ts#SPECIALTY_FOR_CARE_TASK]] (123-134).
- Impact: half the advertised stockperson duties are owner-free direct tools; the specialty has no
  effect on them.
- Fix: bind these to `stockOperatorQualified` with an optional `operatorId`, charge crew hours, and
  add `dispose` to the care-task specialty map.
- Positive regression: a footbath run by a non-specialised hand is refused with
  `manage_workforce`. Negative regression: the owner path stays exempt.

## STK-05 (Medium) - A drench does not clear the persisted FEC burden

- Evidence: `manage_livestock action:drench` sets `drenchPlanId` and adds `efficacy * 2` health
  (registry-livestock-parasites.ts:143-190); `fecEpg` is written only by `fec_test` (40-105); the
  paddock `parasiteLoad` ([livestock-husbandry.ts#parasiteLoadForHerd] 999-1028) has no treatment
  writer.
- Impact: the diagnostic that justified the drench (and that future `drenchEfficacy` calls read)
  never improves, so the herd is re-drenched against a stale burden.
- Fix: in the drench handler, reduce `parasiteProgramme.fecEpg` by `efficacy` and reduce the assigned
  paddock's `parasiteLoad`, stamping a `lastDrenchYearIndex/Day`.
- Positive regression: a targeted rotated drench cuts 950 epg to ~50. Negative regression: a
  resistance-risk repeat leaves the burden high and records resistance.

## STK-06 (Low) - `SPECIALTY_FOR_OPERATION` has no stockperson entry

- Evidence: scheduler/index.ts:249-271 contains no `stockperson` value; the real gates are
  `SPECIALTY_FOR_CARE_TASK` and `SPECIALTY_TASK_REQUIREMENTS`.
- Fix: either add a stockperson operation (e.g., a herd-work order) or document that stockperson is a care/chore specialty only.
- Positive regression: the map documents every specialty or states the exception. Negative regression: no behavior change.

## STK-07 (Low) - The performance score ignores duty attendance

- Evidence: workforce.ts:732-800 writes reliability/morale only; worker-performance.ts:270-330
  folds lifecycle tickets only.
- Fix: fold duty no_shows into `advanceWorkerPerformanceNight`.
- Positive regression: three no-shows lower the score. Negative regression: all-present leaves it unchanged.

## STK-08 (Low) - Night duty hours escape the daily band

- Evidence: labor-system.ts:774-793 (`bookedHours = max(...)`), no `workerWithinDailyShiftCap` in
  `advanceStandingDuties`, double fatigue, and a double overtime premium when duty hours exceed the shift.
- Fix: sum the day, cap it at 1.5x shift, price straight and overtime once, and write fatigue once.
- Positive regression: 8 order hours + 4 duty hours caps at 12. Negative regression: 16 x 2 h duties settle at the cap with `excessHoursIgnored`.

## STK-09 (Low) - Duty-completion rows are not validated

- Evidence: [[src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState]] (1616-1646)
  does not check the `status` enum, the `dutyId` membership or the `workerId` membership.
- Fix: add those three checks.
- Positive regression: a forged `status: 'maybe'` fails the Night invariant. Negative regression: a legitimate `no_show` validates.
