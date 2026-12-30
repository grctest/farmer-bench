# Findings and fixes — milker

Re-derived from the current tree on 2026-12-30. Every finding below is
**source-verified** unless marked. No runtime probe was run.

Severity: **Critical** (core-loop blocker, state corruption, harness crash,
money mint) · **High** (advertised capability dead, materially misleading,
economically exploitable, major compliance gap) · **Medium** (partial mechanic,
hidden state, material agent friction) · **Low** (localized schema/doc/helper
drift).

| Id | Sev | Summary |
|---|---|---|
| MILK-01 | Medium | Parlor stall capacity and `animalIds` do not bound the collected milk volume |
| MILK-02 | Medium | Specialty lives only on `WorkerSeamState`, not `WorkerState` (prior open caveat MILK-01) |
| MILK-03 | Medium | No reachable work-order/delegation/review path for milking; dead task-kind map; phantom `start_work_order` milking order |
| MILK-04 | Medium | Standing-duty `milking` care task bypasses specialty + 0.5 skill floor |
| MILK-05 | Medium | Observation `parlourCrew.enablingTool` names `delegate_work_order` for an unstaffed parlour |
| MILK-06 | Medium | `milkingQueued` has no consumer or alert |
| MILK-07 | Medium | Performance/coaching loop inert for a pure milker |
| MILK-08 | Medium | Fatigue and injury inert at the published 2×/3× parlour load |
| MILK-09 | Medium | `PARLOR_BUSY` unreachable (`parlorSessionCows` always written 0) |
| MILK-10 | Low | Owner milking bypasses owner hours and gets the maximum quality factor |
| MILK-11 | Low | Full-day wage charged on the first session; overtime never applied to milking |
| MILK-12 | Low | `runNightDomainPasses` and `rollInjury` unexported |

---

## MILK-01 (Medium) — stall capacity does not bound collected milk volume

**Finding.** In `tools/livestock/registry-livestock.ts#collectLivestock` the
stall check uses `requestedCows` (`animalIds.length`, or 1 when the herd has no
`individuals`), but the lot is drawn from the whole herd bucket via
`resolveProductUnitDraw(herd, productId)` → `stockUnits = bucket`. A 40-cow herd
with a 6-stall parlor therefore *must* pass a `≤6`-cow subset to pass
`PARLOR_OVER_CAPACITY`, yet that single `collect` drains all 40 cows' accrued
milk; the per-cow `milkLbDay` stamp is then spread over the id count
(`perCowLb = stockUnits * 4 / ids.size`). A caller can also omit `animalIds`
on a herd with no `individuals` array and collect the whole bucket under
`requestedCows = 1`.

**Fix.** In `engine/` add a session-share helper (e.g.
`milkSessionShareUnits(bucketUnits, milkingsPerDay)`), and in
`collectLivestock` cap `stockUnits` at `min(bucket, share * requestedCows /
head)` or require `requestedCows` to cover the herd (`head ≤ stalls` else
`PARLOR_OVER_CAPACITY` before any draw). Persist the per-cow draw so
`milkLbDay` matches the lot.

**Regression scenarios.**
- *Positive:* six-stall parlor, 40-cow herd, `animalIds` of 6 cows → lot ≈
  `6/40` of the accrued bucket (or `PARLOR_OVER_CAPACITY` if the herd exceeds
  stalls with no selection).
- *Negative:* a 1-cow `animalIds` subset cannot drain the other 34 cows' milk;
  the bucket retains the uncollected share.

---

## MILK-02 (Medium) — specialty lives only on the seam (prior MILK-01 caveat)

**Finding.** `WorkerState` (`src/farmbench/engine/labor.ts#WorkerState`) has no
`specialty`; it lives only on `workerSeams[].specialty`
(`engine/state/foundation-seams.ts#WorkerSeamState`). Every consumer resolves the
seam by `workerId` (`setWorkerSpecialty`, `operatorQualifiedForOperation`,
`collectLivestock`, `specialtySkillFactor`, `careTaskBlocker`, observation).
Any state assembly that carries workers without seams reports an unqualified
hand even when `worker.skill >= 0.5`.

**Fix.** Add `specialty?: WorkerSpecialtyId` to `WorkerState`, write it in
`engine/workforce.ts#setWorkerSpecialty` (and mirror on the seam, or make
`workerSpecialtyFor(state, workerId)` the single accessor that reads both),
and assert one-source-of-truth in `engine/state/invariants-extra.ts`.

**Regression scenarios.**
- *Positive:* assign `milker` then run a round-trip through any writer that
  rebuilds the worker list (`updateWorkerDay`, `rollWorkerReliabilityNight`);
  `operatorQualifiedForOperation(..., 'milking')` stays true.
- *Negative:* a worker with skill 0.6 and no specialty still returns
  `SPECIALTY_REQUIRED`; nothing silently defaults to `milker`.

---

## MILK-03 (Medium) — no reachable work-order / delegation / review path

**Finding.**
- `engine/task-assignments.ts#planChore` rejects `kind === 'milking'` with
  `USE_MANAGE_LIVESTOCK` before the specialty branch, so
  `TASK_KIND_SPECS.milking` and `SPECIALTY_TASK_REQUIREMENTS.milking` are dead.
- No public tool creates a `milking` work order, so
  `SPECIALTY_FOR_OPERATION.milking` is unreachable through delegation.
- `start_work_order` (`tools/registry/scheduler.ts`) reads a caller `operation`
  and calls `createOperationWorkOrder`, which accepts any `WORK_ORDER_OPERATIONS`
  member — including `'milking'` — given a `fieldId`. The scheduler has no
  milking effect, so it creates a phantom field order that binds a `milker`,
  books hours and settles as a field job that never touches a herd.
- `verifyTask` only reviews `taskAssignments` tickets or `haul` orders, so no
  owner/foreman review applies to a milking result.

**Fix.** Pick one: (a) implement a real `milking` work order that dispatches to
`collectLivestock` and delete the phantom path; or (b) delete `'milking'` from
`WORK_ORDER_OPERATIONS` and `SPECIALTY_FOR_OPERATION`, delete the dead
`TASK_KIND_SPECS.milking` / `SPECIALTY_TASK_REQUIREMENTS.milking` entries, and
document `manage_livestock collect` as the only milking entry point. In both
cases add a `start_work_order` guard rejecting herd-only operations without a
`herdId`.

**Regression scenarios.**
- *Positive:* `start_work_order { operation: 'milking', fieldId, acres }`
  returns `VALIDATION_ERROR` and mints no work order (option b), or creates a
  herd-scoped order that calls the collect path (option a).
- *Negative:* `assign_task { kind: 'milking', ... }` still returns
  `USE_MANAGE_LIVESTOCK` with the `manage_livestock` enabling tool.

---

## MILK-04 (Medium) — standing-duty `milking` bypasses specialty and skill floor

**Finding.** `engine/workforce.ts#careTaskBlocker` uses
`SKILL_REQUIRED_FOR_CARE_TASK[task] ?? GENERAL_CARE_MIN_SKILL` and
`SPECIALTY_FOR_CARE_TASK[task]`. Neither map contains `milking`, so
`manage_workforce action=roster task=milking` accepts a non-specialist worker at
skill 0.3 and books 1 h against the `wages` account
(`engine/care.ts#CARE_TASK_SPECS.milking`), bypassing the 0.5 `milker` gate.

**Fix.** Add `milking: 'milker'` to `SPECIALTY_FOR_CARE_TASK` and
`milking: 0.5` to `SKILL_REQUIRED_FOR_CARE_TASK` in
`src/farmbench/engine/workforce.ts`.

**Regression scenarios.**
- *Positive:* `manage_workforce roster task=milking` with an employed
  non-specialist returns `SPECIALTY_REQUIRED` (`enablingTool: manage_workforce`)
  and no duty is written.
- *Negative:* a skill-0.4 worker with the seam specialty still returns
  `SKILL_TOO_LOW`; a skill-0.6 `milker` succeeds.

---

## MILK-05 (Medium) — wrong next enabling tool for an unstaffed parlour

**Finding.** `engine/observe-views.ts` (parlourCrew) sets
`enablingTool: qualifiedCrew.length === 0 ? 'delegate_work_order' : …`.
`delegate_work_order` cannot assign the specialty and no milking work order
exists (MILK-03), so the pointer is a dead end. `manage_dairy get_dairy_status`
already returns `manage_workforce action=specialty`.

**Fix.** In the parlour-crew projection choose
`manage_workforce action=specialty` when an employed worker exists with skill ≥
0.5 but no `milker` seam, `hire_worker` when no worker exists, and
`train_worker` when the best worker is below 0.5.

**Regression scenarios.**
- *Positive:* dairy herd, one non-specialist worker → observation
  `parlourCrew[0].enablingTool === 'manage_workforce action=specialty'`.
- *Negative:* it is not `delegate_work_order`, and with a qualified milker the
  pointer moves to `manage_livestock action=collect` (done < due) or
  `sell_direct`.

---

## MILK-06 (Medium) — `milkingQueued` has no consumer or alert

**Finding.** `tools/livestock/registry-livestock.ts#queuedMilkingRejection`
stamps `milkingQueued: true` on the herd. No scheduler, Night pass or alert
consumes it; it is only visible in the herd detail projection
(`tools/registry/animal-care.ts` `manage_dairy status`) and is cleared only by a
later successful `collect`.

**Fix.** Add an `observe-alerts.ts` alert keyed on `milkingQueued` (severity
medium) with the same enabling tool as the rejection, and clear the flag in
`setWorkerSpecialty` when the named worker becomes qualified (or at Night).

**Regression scenarios.**
- *Positive:* a rejected collect sets `milkingQueued`; the next
  `buildObservation` contains an alert naming `manage_workforce` and the herd
  id; assigning the specialty then collecting clears the flag and the alert.
- *Negative:* a successful collect on a previously queued herd sets
  `milkingQueued: false` and the alert disappears.

---

## MILK-07 (Medium) — performance/coaching loop inert for a pure milker

**Finding.** `engine/worker-performance.ts#coachWorker` requires
`seam.tasksCompleted >= 1`; `#advanceWorkerPerformanceNight` only scores
`taskAssignments`; `collectLivestock` never creates a task. So a milker who only
milks never gets a performance score change, and `workerSkillFactor`'s
performance term stays at the 0.85 default.

**Fix.** Fold milking outcomes into the seam in
`tools/livestock/registry-livestock.ts#collectLivestock` (e.g. via
`upsertWorkerSeam` with a bounded EWMA over the settled `netPriceMultiplier`
band, plus an incident count on gate rejections), and allow
`coachWorker`/`warnWorker` when `tasksCompleted + milkingSessions >= 1` (add a
`milkingSessions` counter to the seam).

**Regression scenarios.**
- *Positive:* three clean milking sessions raise `performanceScore` measured by
  `get_worker_performance` and `workerSkillFactor`.
- *Negative:* a dumped/blocked session does not credit `tasksCompleted` or mint
  a quality bonus; `warn_worker` lowers the score.

---

## MILK-08 (Medium) — fatigue and injury inert at the published parlour load

**Finding.** `engine/labor.ts#fatigueGainForHours` is `5*max(0,hours-8)` → 0 for
a 2× 40-cow day (5 h) and a 3× day (7.5 h). `rollInjury` requires
`hoursWorked >= 6`, so a 2× day can never injure the milker and the fatigue
debit in `workerSkillFactor` never fires from parlour work.

**Fix.** Charge a milking-specific fatigue increment per session in
`collectLivestock` (e.g. via `updateWorkerDay` with a `fatigueGain` override or
a small published rate per parlour hour), and lower the animal-handling injury
threshold/draw so a 2× day has a non-zero hazard.

**Regression scenarios.**
- *Positive:* a 3× 40-cow day raises worker fatigue and can roll an injury at
  Night; the fatigue debit reduces `workerSkillFactor`.
- *Negative:* a single 2.5 h session adds no more fatigue than a published
  per-hour rate and never crosses the 90-point availability cutoff.

---

## MILK-09 (Medium) — `PARLOR_BUSY` unreachable

**Finding.** `tools/livestock/registry-livestock.ts#collectLivestock` reads
`parlor.parlorSessionCows` for the `PARLOR_BUSY` check, then writes
`parlorSessionCows: 0` into `parlorMachine` (line ~1479). No other writer
increments it (`parlorSessionCows` appears only there and in the machinery
readout), so the session counter never accumulates and the published
`PARLOR_BUSY` code can never fire.

**Fix.** Write the cumulative count:
`parlorSessionCows: (sameSession ? (parlor.parlorSessionCows ?? 0) : 0) + requestedCows`
after the stall check, and validate it in the machinery invariants.

**Regression scenarios.**
- *Positive:* six-stall parlor; collect 4 cows then 3 more in the same day →
  the second call returns `PARLOR_BUSY` with `cowsInSession: 4`, `enablingTool:
  end_day`.
- *Negative:* a fresh day (or `end_day`) admits up to the stall count.

---

## MILK-10 (Low) — owner milking bypasses owner hours and maxes quality

**Finding.** In `collectLivestock`, `recordOperatorHoursWorked` is only called
for `boundMilker`; when the owner milks (`chosenWorkerId === 'W-owner'`),
`workerSkillFactor(state, null)` returns 1 (higher than any hired hand's
0.9–1.0 band). Owner hours never enter `ownerHoursForState`’s 10 h/12 h budget.

**Fix.** Record owner hours for the milking session and use the same
skill/performance term — or the owner’s published factor — so owner milking is
not strictly superior to a trained milker.

**Regression scenarios.**
- *Positive:* owner-only milking increments the owner's worked hours in
  `get_action_capacity`.
- *Negative:* `netPriceMultiplier` for an owner-milked lot is not greater than
  for a fully trained (skill 1.0, performance 1.0) milker.

---

## MILK-11 (Low) — full-day wage on the first session; no overtime

**Finding.** `collectLivestock` sets
`milkingWageHours = parlorMilkingHours(herd.head, scheduledMilkings)` and
`updateWorkerDay({ paidHours: milkingWageHours, overtimeAllowed: false })`, so
the whole-day wage is settled on the first session (even if later sessions never
run) and the overtime multiplier is never applied to a milking hand, while
`workerWithinDailyShiftCap` still limits actual worked hours to 1.5× shift.

**Fix.** Settle `milkingSessionHours(head) * milker.hourlyWageCents` per session
or keep the day wage but gate posts on `milkingsToday`; pass the published
`TASK_OVERTIME_MULTIPLIER` consistent with the other worker-bound paths when the
day exceeds the shift.

**Regression scenarios.**
- *Positive:* a herd that runs 1 of 2 sessions pays 2.5 h × rate, not 5 h.
- *Negative:* a 2× day pays the same total as two single sessions and cannot
  double-post via `milkingWagePaidOrdinal`.

---

## MILK-12 (Low) — unexported anchors

**Finding.** `src/farmbench/engine/labor-system.ts#runNightDomainPasses` and
`#rollInjury` are module-private while the audit surface names them as inspection
anchors (prior F-01/F-02).

**Fix.** Export both (pure-enough helpers), or correct the anchor list in
`lat.md/machinery-labor.md` so the documented `[[...#…]]` links resolve to real
exports.

**Regression scenarios.**
- *Positive:* a unit test imports `rollInjury` and runs a seeded injury roll.
- *Negative:* no behaviour change if the export is added; unexported symbols
  remain unreferenced by tests.

---

## Out of scope / not reported

- Separate milker wage band: does not exist and is not expected (pay flows from
  the hired role's band). Not a finding.
- `SPECIALTY_FOR_OPERATION.milking = 'milker'`,
  `PARLOR_HOURS_PER_40_COWS = 2.5`, `MAX_SPEND_AUTHORITY_CENTS` and
  `regulatorStandingView` are confirmed live in current source (historical
  remediation notes).
