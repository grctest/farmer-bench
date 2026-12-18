# Findings and fixes — `machine_operator` (minSkill 0.6)

Severity: **Critical** (core-loop blocker, state corruption, harness crash, money mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, material agent friction) · **Low** (localized schema/document/helper drift).

Current counts: **0 Critical · 2 High · 7 Medium · 3 Low.** All are `source-verified`; none were runtime-probed.

MO-01..MO-05 are the historical IDs preserved from the prior audit/caveat and re-derived against current source. MOP-A1..A3 from the prior folder were re-checked: MOP-A2 → MO-03, MOP-A3 → MO-04, MOP-A1 → MO-12.

---

## MO-06 — Night `dailyLaborCycle` result is re-fed through `updateWorkerDay`, double-applying fatigue and overtime pay (High)

- **Evidence (source-verified):** `src/farmbench/engine/labor-system.ts#dailyLaborCycle` (164–196) returns `worker` with `fatigue = worker.fatigue + fatigueGainForHours(cappedHours)` and `payAccruedCents += overtimePremiumCents` (premium only, per its doc). In `src/farmbench/engine/labor-system.ts#createLaborSystem`'s Night block (771–782) that `cycle.worker` is passed to `src/farmbench/engine/labor.ts#updateWorkerDay` with `{ hoursWorked, overtimeAllowed: hoursWorked > worker.shiftHours, overtimeMultiplier: 1.5 }`. `updateWorkerDay` (178–198) again adds `fatigueGainForHours(hoursWorked)` and pays `regular + (hoursWorked - shiftHours) * wage * 1.5`. For a 10 h day at 2,000 c/h the hand gains 20 fatigue (expected 10) and accrues (2×2,000×0.5) + (8×2,000 + 2×2,000×1.5) = 2,000 + 22,000 = 24,000 c (expected 22,000 c); the 1.5× cap is also exceeded in pay when `rawHours > 12`. This is the machine operator's pay/fatigue seam on every long field day.
- **Exact fix:** make the nightly cycle the single authority. In `labor-system.ts#createLaborSystem`, when `cycle !== undefined`, call `updateWorkerDay(cycle.worker, { hoursWorked: 0, paidHours: 0, overtimeAllowed: false, overtimeMultiplier: OWNER_OPERATOR_BANDS.overtimeMultiplier })` and have `dailyLaborCycle` add straight-time pay for `min(cappedHours, shiftHours)` as well as the capped premium; when no cycle, keep the current `updateWorkerDay` path. Alternatively extend `WorkerDayInput` with `fatigueAlreadyApplied`/`premiumAlreadyApplied` flags and short-circuit both re-applications. Add a comment in `labor.ts#updateWorkerDay` that it is not composable with `dailyLaborCycle` unless those flags are set.
- **Positive regression:** a 10 h day at 2,000 c/h with shift 8 h raises fatigue by exactly 10 and `payAccruedCents` by exactly 22,000 c; `wagesPayableCents` and `pay_payroll` cash movement reconcile to that figure.
- **Negative regression:** a 14 h raw booking pays at most `8×wage + 4×wage×1.5 = 14×wage` with fatigue gain 20, never a second premium; no worker reaches fatigue 90 from two 10 h days when the 12-point Night recovery is applied.

## MO-07 — Work-window (smoke/lightning) gate missing from scheduler fresh dispatch (High)

- **Evidence (source-verified):** `src/farmbench/engine/work-windows.ts#workWindowGateForOrder` (340) is the published order-level authority. It is called by `tools/registry-work-orders.ts#createOperationWorkOrder` (~1058) and, through `src/farmbench/engine/scheduler/index.ts#workWindowGateForDispatch` (598), only at the two **resume** sites (1821, 1923). The fresh queued→active binding loop in `runScheduler` (1240–1417) checks `field.trafficable`, `machineCapabilityVerdict`, `operatorQualifiedForOperation` and capacity, but never calls the work-window gate. A queued machine order can therefore be reserved and progressed inside a `SMOKE_RESTRICTED` or `LIGHTNING_WINDOW` day even though the tool activation path would have refused it.
- **Exact fix:** in `runScheduler`'s queued loop, immediately before `reserveWorkOrder(order, machineId, operatorId)` (1416), compute `const windowGate = workWindowGateForDispatch(state, order, field, completedClock);` and, when `windowGate.code !== 'OK'`, either `pauseWorkOrder(order, 'weather', windowGate.code, ...)` or hold it with `resumeAfterTick = completedClock.ticks + restartDelayHours * ticksPerHour`, emitting an effect with `code: windowGate.code` and `enablingTool: windowGate.enablingTool`. Use the same helper at both binding sites so activation, resume and auto-dispatch share one verdict.
- **Positive regression:** an order queued on a day whose cached `workWindow.today.lightningWindow === true` stays queued/paused with `LIGHTNING_WINDOW` and `enablingTool: manage_work_windows`, and resumes after the restart delay.
- **Negative regression:** with a neutral work-window seam, auto-dispatch still binds a qualified operator and capable machine (no new phantom block); a `trafficOverride` order still respects the override without bypassing smoke/lightning.

## MO-01 — Operator skill/fatigue does not modulate breakdown or wear (Medium, historical, still open)

- **Evidence (source-verified):** `src/farmbench/engine/machinery.ts#breakdownHazard` (301) uses only `condition` and `hours`; `#machineBreakdownProbability` (317) adds neglect and cold risk; `src/farmbench/engine/machinery-system.ts:423–437` multiplies by `ppeHazardFactor` but passes no operator skill/fatigue. `src/farmbench/engine/workforce.ts#workerSkillFactor` (1190) modulates only settled harvest value (`crop-completion-harvest.ts:1379`). A low-skill operator therefore runs the same breakdown hazard as a high-skill one.
- **Exact fix:** add `operatorSkillFactor` (or `operatorId`) to `MachineWearInput`/the breakdown call site in `machinery-system.ts`: resolve the bound order's operator via `order.operatorId`, compute `factor = workerSkillFactor(state, operatorId)` (or a dedicated inverse-skill multiplier), scale `wearPoints` and `breakdownHazard` by `1 + (1 - factor) * SKILL_WEAR_UPLIFT_PCT` with a published, clamped constant; keep `W-owner` and CONTRACTOR neutral. Publish the constant in `machinery.ts` and add it to `lat.md/machinery-labor.md#Machinery wear`.
- **Positive regression:** identical machine/hours with skill 0.6 vs 0.9 produce strictly higher wear points and breakdown probability for the low-skill operator.
- **Negative regression:** no operator / owner run produces exactly the legacy hazard; probabilities remain clamped to the published 0.25/0.6 caps.

## MO-02 — Contractor fallback is advisory, not an automatic re-route (Medium, historical, still open)

- **Evidence (source-verified):** the scheduler's shortfall branch (`src/farmbench/engine/scheduler/index.ts:1383–1402`) emits `CAPACITY_SHORTFALL` with `enablingTool: 'hire_contractor'` and leaves the order queued; `runScheduler` has no `bookContractor` call. `contractor-capacity.ts#bookContractor` and `tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` are only reached through an explicit agent tool call.
- **Exact fix:** add an opt-in auto-fallback in `createSchedulerSystem`/`runScheduler`: after a shortfall persists past a published `CONTRACTOR_FALLBACK_AFTER_DAYS`, look up `contractorPoolCrewDays` for the operation's service, call `bookContractor` with the state-derived quote and crop/header context, stamp the order `effectData.contractorBookingId`, and let `coop-system.ts#settleDueContractorBookings` post the cost. Keep the notice while awaiting capacity; refuse if `bookContractor` returns `CONTRACTOR_UNAVAILABLE`. Gate on `externalLaborAllowed(state)`.
- **Positive regression:** with no free operator/machine and available contractor crews, the order is covered by a booked contractor, cost posts to `contractor_expense`, and the field effect settles.
- **Negative regression:** with an exhausted pool the order stays queued with `CONTRACTOR_UNAVAILABLE.nextAvailableWeek`, and no cost is charged for unperformed work.

## MO-03 — Specialty persists on the worker seam and is role-free (Medium, historical, still open)

- **Evidence (source-verified):** `src/farmbench/engine/labor.ts#WorkerState` (80–131) has no `specialty` field; `src/farmbench/engine/state/foundation-seams.ts#WorkerSeamState` (374+) does. `src/farmbench/engine/workforce.ts#setWorkerSpecialty` (991–1011) checks `worker.employed` and `worker.skill >= 0.6` but never `worker.role`, so a `livestock`/`field` role with skill ≥ 0.6 can hold `machine_operator`. `operatorQualifiedForOperation` reads `seam?.specialty`.
- **Exact fix:** add `readonly specialty?: WorkerSpecialtyId` to `WorkerState`, have `setWorkerSpecialty` write both `WorkerState.specialty` and the seam (seam becomes a projection), add an allowed-role set (`operator`, `foreman`) for machine_operator and return `ROLE_NOT_ELIGIBLE` otherwise, and extend `state/invariants-foundation.ts` to assert seam/WorkerState parity and role eligibility. Update `observe-views.ts#crewReadinessView` to read the canonical field.
- **Positive regression:** a hired `operator` with skill 0.7 assigned `machine_operator` binds a harvest work order; snapshot/reload preserves the specialty on `WorkerState`.
- **Negative regression:** a forged seam naming `machine_operator` for a `livestock` role or a non-employed hand fails `assertStateInvariants`, and no machine operation binds to it.

## MO-04 — Hire market and wage band drift for the role (Medium, historical, still open)

- **Evidence (source-verified):** `labour-management.ts#hireMarketCandidate` (711–763) publishes only skill, reliability and wage ask — no role; `#hireMarketPoolSize` (613) is phase-driven, not role-driven. `ROLE_WAGE_BAND` (133–139) maps `operator → machinery` (the only operator pay authority), so there is no `machine_operator` band. In peak phases skill can draw as low as 0.3 (`744–747`), below the machine_operator 0.6 floor; hiring that candidate with `specialty: machine_operator` via `manage_workforce` charge-on-hire then returns `SKILL_TOO_LOW`.
- **Exact fix:** either (a) add role-aware market candidates keyed by `role` so operator candidates draw within [0.6, 2.0], and document `machinery` as the machine_operator wage band in `lat.md/machinery-labor.md#Hiring, morale, and comp`; or (b) in `workforce.ts#workforceToolEntries` `hire` case, pre-check the candidate's skill against `WORKER_SPECIALTIES[specialty].minSkill` **before** invoking `hire_worker`, returning `SKILL_TOO_LOW` with `enablingTool: train_worker` and no hire/ledger side effect.
- **Positive regression:** `get_hire_market` shows operator candidates all ≥ 0.6 and hiring one with `specialty: machine_operator` yields a qualified worker in one atomic success.
- **Negative regression:** requesting `machine_operator` on a 0.3-skill candidate returns `SKILL_TOO_LOW` with no new `WorkerState` and no `POST-` entry.

## MO-05 — Night standing-duty hours can exceed the 1.5× daily band (Medium, historical, partially resolved)

- **Evidence (source-verified):** `workforce.ts#setStandingDuty` (343) and `#advanceStandingDuties` (720) gate a task only through `careTaskBlocker`→`workerAvailable(worker, task.hours)`, which checks `hours <= shiftHours*1.5` per task, not cumulatively with already-scheduled work. `labor-system.ts:759–770` then adds `dutyHours` to `hoursWorked`/`bookedHours` without a `workerWithinDailyShiftCap` check. The Night pass now caps fatigue once through `dailyLaborCycle` (partial improvement over the prior finding), but pay still uses raw `hoursWorked`.
- **Exact fix:** in `workforce.ts#careTaskBlocker` (and `setStandingDuty`), require `workerWithinDailyShiftCap(state, worker, CARE_TASK_SPECS[task].hours + dutyHoursReservedForState(state))`; in `labor-system.ts#createLaborSystem`, cap `dutyHours` with `Math.min(dutyHours, Math.max(0, worker.shiftHours * DAILY_SHIFT_CAP_MULTIPLIER - orderHours))` before adding to `rawHours`.
- **Positive regression:** a hand already booked for 12 h on work orders cannot also be rostered to a 2 h duty; the Night pass records at most 12 h of pay/fatigue for that day.
- **Negative regression:** a hand with zero scheduled hours can still take a normal duty rotation; no duty completion is silently dropped without a `DUTY_UNAVAILABLE` notice.

## MO-08 — `manage_workforce` hire+specialty can partially commit on `SKILL_TOO_LOW` (Medium, new)

- **Evidence (source-verified):** `tools/registry/workforce.ts#workforceToolEntries` `hire` case (53–91) invokes `hire_worker`, which posts the hiring cost and creates the worker, then calls `setWorkerSpecialty`. On failure it returns `{ state: assigned.state, code: assigned.code }`. Because the dispatcher commits `result.state` for any code (`runner/dispatcher.ts#invokeToolCore:1608–1641`), the agent sees `SKILL_TOO_LOW` while a hired, charged, unqualified worker has been persisted — a retry can duplicate the hire.
- **Exact fix:** pre-validate the specialty floor and role against the market candidate before invoking `hire_worker` (return `SKILL_TOO_LOW`/`ROLE_NOT_ELIGIBLE` with no side effect); if the hire must proceed, return `code: 'PARTIAL'` with `data.specialtyOutcome` so the agent knows the worker exists and can call `train_worker` then `manage_workforce(action=specialty)`.
- **Positive regression:** hiring a 0.5-skill candidate with `specialty: machine_operator` creates nothing and posts no ledger entry, returning `SKILL_TOO_LOW` + `train_worker`.
- **Negative regression:** a successful hire+specialty posts exactly one hire cost and yields one worker with the specialty; re-calling with the same `workerId` returns `DUPLICATE_WORKER`.

## MO-09 — No machinery standing duty / rotation for the operator role (Medium, new)

- **Evidence (source-verified):** `workforce.ts#setStandingDuty` requires `isCareTask(task)`, and `care.ts#CARE_TASKS` (18–35) contains only husbandry tasks; `tools/registry/workforce.ts` `roster` rejects non-care tasks (100–102). `setSprayStandingDuty` exists only for `spray_hand`. Machine-operator capacity is therefore dispatched only through work orders; the prompt's "standing duty places the operator on the right days" has no machine-operation form.
- **Exact fix:** add a `machine_duty` kind to the workforce seam with `{ operation, fieldId, assignees, intervalDays }`, a `setMachineStandingDuty` writer validated against `SPECIALTY_FOR_OPERATION` and `operatorQualifiedForOperation`, and a `run_round`/Night materializer that queues (does not hand-execute) the corresponding work order with a qualified, rested hand. Wire a `manage_workforce(action=machine_duty)` case and publish it in `CrewReadinessObservation.standingDuties`.
- **Positive regression:** a booked 3-day till rotation materialises a queued till order on each due day with a qualified operator, and `standingDutyAlerts` reports an overdue rotation.
- **Negative regression:** assigning `machine_duty` to a hand without the machine_operator specialty or above the daily shift cap returns `SPECIALTY_REQUIRED`/`OPERATOR_EXHAUSTED` with `enablingTool: manage_workforce`.

## MO-10 — `TASK_KIND_SPECS` spec drift for machine operations (Low, new)

- **Evidence (source-verified):** the prompt requires `task-assignments.ts#TASK_KIND_SPECS` to include each mapped operation with `machine_operator` as required specialty. `TASK_KIND_SPECS` (54–159) has no field-operation entries and `ChoreSpec` has no `requiredSpecialty` field; `SPECIALTY_TASK_REQUIREMENTS` (447–459) covers only `harvest_support` and `ditch_mowing`. The real authority is `scheduler/index.ts#SPECIALTY_FOR_OPERATION`.
- **Exact fix:** do not duplicate the map. Correct the prompt/`lat.md` wording to state that field operations are gated by `SPECIALTY_FOR_OPERATION` while `TASK_KIND_SPECS`/`SPECIALTY_TASK_REQUIREMENTS` govern one-off chores; optionally add a cross-reference comment in `task-assignments.ts` pointing to `SPECIALTY_FOR_OPERATION`.
- **Positive regression:** documentation/symbol check resolves every machine operation's specialty through `SPECIALTY_FOR_OPERATION` only.
- **Negative regression:** no secondary specialty table is introduced that could drift from the scheduler map.

## MO-11 — Machinery PPE is a hazard discount, not a work-order check/consume (Low, new)

- **Evidence (source-verified):** `labour-compliance.ts#PPE_PROFILES` (133) and `#ppeHazardFactor` (185) are live in the breakdown roll (`machinery-system.ts:425/426`) and activation annotation (`registry-work-order-activation.ts:496`), but only `sprayPPEStocked`/`flowerCutPPEStocked` gate a work order; no machine-operation entry checks or consumes PPE.
- **Exact fix:** add a published `MACHINE_PPE_PROFILE_IDS` set (e.g. `hearing`, `gloves`) and a `machinePPEStocked(state)` helper using `usablePPEQuantity`, then call it from `activateOperationWorkOrder` for machine operations with `code: 'PPE_REQUIRED'` and `enablingTool: buy_ppe`/`manage_compliance`, or explicitly document in `lat.md/machinery-labor.md` that PPE is a priced hazard discount only (a deliberate product decision) and remove the implication of a binding check from the prompt.
- **Positive regression:** a machine order without issued hearing/glove stock is refused with `PPE_REQUIRED`; after buying stock binding succeeds and the breakdown hazard falls.
- **Negative regression:** existing standard runs without PPE stock keep their current hazard factor (no silent change to golden state) when the documentation option is chosen.

## MO-12 — American-spelling `labor-management.ts` citation drift (Low, historical MOP-A1)

- **Evidence (source-verified):** `src/farmbench/engine/labor-management.ts` does not exist; the single live hiring authority is `src/farmbench/engine/labour-management.ts` (834 lines). The prompt explicitly asks to keep the old citation visible as a documentation-drift finding.
- **Exact fix:** update the citation in `prompts/plan-prompt/workers-10-machine-operator-specialty.md` and any `lat.md` references to the British spelling while retaining a one-line note that the American spelling is a historical alias; do not create a shim module.
- **Positive regression:** every `src/farmbench/...ts#symbol` citation in the audit resolves to an existing file and exported symbol.
- **Negative regression:** n/a (documentation only); no runtime behavior changes.

---

## Finding-to-stage map

| Finding | Stages affected |
|---|---|
| MO-06 | 4, 6, 13; gate 6 |
| MO-07 | 2, 10; gate 2 |
| MO-01 | 3, 8, 4 (breakdown); gate 4 |
| MO-02 | 4, 12, 13 |
| MO-03 | 1, 5; gate 1 durability note |
| MO-04 | 1, 6 |
| MO-05 | 4, 6 |
| MO-08 | 1, 6 |
| MO-09 | 4, 5 |
| MO-10 | 5 |
| MO-11 | 7 |
| MO-12 | documentation cross-cut |
