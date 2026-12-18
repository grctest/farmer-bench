# Findings and fixes - large-crew multi-foreman farmer

All findings are **source-verified** against the current tree unless marked otherwise. No tests were run; the proposed regression scenarios are designs, not results. Severity scale: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

Summary: 1 Critical, 5 High, 8 Medium, 8 Low.

---

## Critical

### LCF-01 - Withheld wages are re-withheld every Night and cannot be released

- **Evidence:** `src/farmbench/engine/labor.ts#failedReviewWithholdingCents` sums `hours * wage` for *every* failed ticket not reviewed ok, with no deduction for what was already withheld; `#settleWorkerPay` withholds up to that amount from each Night's accrual and **adds** it to `withheldPayCents`; `src/farmbench/engine/delegation.ts#verifyTask` releases only when `reopeningFailed && outcome === 'ok'` (a failed critical ticket). A reviewed-bad ticket is terminal `verified`, so it can never be reopened. `src/farmbench/engine/task-assignments.ts#taskAssignmentRetirable` refuses to retire it while withholding remains.
- **Impact:** one failed or bad-reviewed ticket can withhold the same price on every subsequent Night while the hand keeps working. The farm keeps the cash, the worker is never paid, the ticket fills the bounded 120-ticket ledger, and once the ticket is reviewed-ok with withholding left, `src/farmbench/engine/labor.ts#assertWithholdingReconciled` throws a `TypeError` on the next review of that worker - classified as a harness fault. Terminal NAV is overstated because unreleased withholding is not an NAV obligation.
- **Fix:** persist withholding per task (a `withheldTaskIds`/`withheldCentsByTask` map on the worker seam or a ledger once-key), compute the remainder once, release it on any review outcome or ticket retirement, and include unreleased withholding in the `obligations` NAV bucket. Do not withhold a worker's whole accrual for a non-failed ticket.
- **Positive regression:** one failed critical 2 h ticket at 2,000c/h -> Night withholds exactly 4,000c; next Night with 4,000c new accrual withholds 0; owner `verify_task` ok releases 4,000c into `wagesPayableCents`; `withheldPayCents` is 0 and the ticket retires.
- **Negative regression:** a reviewed-bad non-critical `water_round` must not withhold the hand's entire day pay, and a second Night must never increase `withheldPayCents` for an already-withheld ticket.

---

## High

### LCF-02 - The review surface silently records "ok"

- **Evidence:** `src/farmbench/tools/registry/delegation.ts:81` maps `stringArg(input,'outcome') === 'bad' ? 'bad' : 'ok'`; `:82-93` defaults `reviewerId` to `task.managerId` (the foreman) before the owner. `src/farmbench/tools/registry.ts#mutationToolArgKeys` drops `outcome` and `reviewer_id` from the provider schema because the description never names them (they remain in `input-schema-fallbacks.json`, so dispatch would accept them if guessed).
- **Impact:** a schema-driven agent cannot mark bad work and cannot have the owner review a foreman's ticket. A typo such as `outcome: "fail"` is recorded as `ok`. This defeats the review discipline the persona is built on.
- **Fix:** add `verify_task` to `REQUIRED_TOOL_ARGS` (or a per-tool fallback entry plus description words) so `taskId` and `outcome` are advertised; type `outcome` as enum `ok|bad`; reject anything else; default `reviewerId` to `ORG_OWNER_ID` unless explicitly supplied (or require it).
- **Positive regression:** `verify_task {task_id, outcome: "bad", reviewer_id: "W-owner"}` on a foreman ticket records `reviewed_bad` with reviewer `W-owner` and triggers the documented withholding once.
- **Negative regression:** `outcome: "fail"` returns `VALIDATION_ERROR` and changes no state; a bare `verify_task {task_id}` reviews as the owner, not as the task's foreman.

### LCF-03 - The foreman autonomy grant cannot be enabled

- **Evidence:** `src/farmbench/tools/registry/labor-performance.ts:79` reads `input['autoVerify']`, but `src/farmbench/tools/registry.ts#mutationToolArgKeys` filters `autoVerify` out of `set_autonomy_policy`'s provider schema (no described word matches). `src/farmbench/engine/delegation.ts#nightAutoVerify` and `#verifyTask` both require `autoVerify === true`.
- **Impact:** the advertised "foreman may self-review critical tasks" capability is dead by default; critical unreviewed work always fails closed unless the owner reviews (which LCF-02 also blocks for foreman tickets).
- **Fix:** advertise `autoVerify` (boolean) on `set_autonomy_policy` via `REQUIRED_TOOL_ARGS`/description, and echo it in the status readout.
- **Positive regression:** `set_autonomy_policy {worker_id: "W-002", review_threshold: 0.5, autoVerify: true}` enables `nightAutoVerify` for a 0.6-scored critical ticket.
- **Negative regression:** with `autoVerify` false, the Night pass must fail the critical ticket closed and the policy preview must report `projectedFailsClosed: 1`.

### LCF-04 - Foreman-led delegation is not expressible and not scoped

- **Evidence:** `src/farmbench/engine/delegation.ts#delegateWorkOrder` checks `canSupervise(managerId)` and the foreman operation blocklist but never that `workerId` reports to `managerId`; `src/farmbench/tools/registry/delegation.ts` reads `managerId` while `mutationToolArgKeys` drops it from the provider schema. `assign_task` has the same missing relationship check and no advertised `manager_id` at all.
- **Impact:** a foreman can hand work to any hand, and the foreman authority path (allowlist, spend limit) is only reachable with an unadvertised key. In a multi-foreman operation the org tree does not constrain delegation.
- **Fix:** keep `managerId` in the schema, and add `managerFor(state, workerId) === managerId` (owner exempt) before the spend/allowlist checks in both `delegateWorkOrder` and `assign_task`.
- **Positive regression:** foreman `W-002` with one report `W-005` can delegate to `W-005`; the order records `managerId: W-002` and its spend limit applies.
- **Negative regression:** `W-002` delegating to a hand under another foreman returns `NOT_TASK_MANAGER` (new code) with no state change.

### LCF-05 - Crew economics are unproven and the arithmetic points negative

- **Evidence:** no fixed-seed crew run artifact exists. The committed no-crew baseline (`docs/reference/scripted-year-baseline.json`, committed-artifact, dated, labelled `ruleset: standard`) is unprofitable on every seed (-23,045,970 / -27,508,202 / -16,597,981c against 35,110,638c opening NAV, zero harvested crop lots). The wage floor is 1,500c/h (`src/farmbench/catalog/data/labour/labour.json`), so a 10-hand crew at 8 h/day for 365 days costs 43,800,000c against 10,000,000c opening cash (`src/farmbench/engine/scenario.ts#STARTING_CASH_CENTS`) and a 5,000,000c operating line.
- **Impact:** the persona's core economic premise - a large crew whose added output covers wages - is unsupported. Even half a year of a full crew exceeds opening liquidity. This is an economic result, not a code defect.
- **Fix direction:** commit a fixed-seed 365-day crew reference run with a margin decomposition (added gross output vs wages, comp, training, penalties, hiring), and recalibrate opening scale or wage bands if the margin is negative. Until then the economic verdict is Not established.
- **Positive regression:** a committed crew reference artifact shows positive margin = added gross output - all labour costs on a fixed seed, reproduced by `scripts/check-reference-year.ts`.
- **Negative regression:** the artifact must fail if the crew's wage+comp+penalty total exceeds the added gross output, even when terminal NAV is positive for unrelated reasons.

### LCF-06 - Wages accrue on weather-paused orders that hold no operator

- **Evidence:** `src/farmbench/engine/labor-system.ts:585-615` counts `active`, `paused_weather` and non-no-show `paused_operator` orders as 2 h/phase for `orderHoursByOperator`; `src/farmbench/engine/scheduler/work-orders.ts#orderHoldsOperator` explicitly excludes `paused_weather` and `paused_zone_blocked` because those pauses release the operator.
- **Impact:** a bound crew is paid standby wages with zero progress during weather pauses (and while paused for exhaustion). With 10 hands this is up to ~60 paid hours/day of no work.
- **Fix:** derive payable order hours from `orderHoldsOperator` (or add an explicit standby policy with its own published pay rule) in `createLaborSystem`.
- **Positive regression:** a weather-paused order accrues 0 payable hours for its stamped hand, and the hand can be rebound elsewhere.
- **Negative regression:** an active order still accrues its 2 h/phase and the overtime premium.

---

## Medium

### LCF-07 - Caller-chosen `seasonPhase` prices hiring while being echoed as ignored

- **Evidence:** `src/farmbench/tools/registry/labor.ts:360-380,587-591` uses the requested phase for the pool, surge and cost, then reports it under `ignoredArgs` when it differs from the clock-derived phase. `get_hire_market` has the same pattern.
- **Impact:** an agent can pick the off-peak pool and pricing during a crunch while the response says the argument was discarded.
- **Fix:** always price from `onboardingPhaseForDay(state.clock.day)` and echo the request as ignored, or honour the request openly (remove it from `ignoredArgs`).
- **Positive regression:** requesting `seasonPhase: "harvest"` on a harvest day prices the surge and reports no ignored arg.
- **Negative regression:** requesting `seasonPhase: "field"` on a harvest day still charges the harvest surge and reports the arg as ignored.

### LCF-08 - The default hire bypasses the seeded market ceiling

- **Evidence:** `src/farmbench/tools/registry/labor.ts:400-424`: `marketSkillCeiling` is computed only when `skill` was declared, and `requestedSkill` defaults to 1. Omitting `skill` therefore yields skill 1.0 even when every candidate is lower; declaring it clamps to the pool.
- **Impact:** candidate-derived quality is bypassed by the simplest call, and the hire skips onboarding (skill >= 0.8).
- **Fix:** compute the ceiling whenever no indexed candidate is selected, and apply it to the default too.
- **Positive regression:** a pool whose max skill is 0.7 hires at 0.7 with no index.
- **Negative regression:** omitting `skill` never yields a higher skill than declaring the same value.

### LCF-09 - Approved leave does not block task or order binding

- **Evidence:** `src/farmbench/engine/delegation.ts:852-858` and `src/farmbench/tools/registry/labor.ts:1171-1195` check fatigue/injury/illness but not `timeOffDays`; `src/farmbench/engine/labor.ts#workerAvailable` is the only leave gate and is used by dispatch.
- **Impact:** a hand on approved leave can be stamped as a delegate or assigned a chore, then silently reassigned.
- **Fix:** use `workerAvailable(worker, hours)` in both binding paths.
- **Positive regression:** delegating to a hand with `timeOffDays > 0` returns `OPERATOR_EXHAUSTED` with the rest tool hint.
- **Negative regression:** a hand with `timeOffDays` 0 but high fatigue below 90 can still be bound.

### LCF-10 - Two unfiled labour-obligation penalty authorities

- **Evidence:** `src/farmbench/engine/labour-compliance.ts:414-462` charges the full day-accrued capped penalty at Night when the optional compliance seam exists; `src/farmbench/engine/finance/payroll-night.ts:30-93` charges only the two-day follow-up when it does not. Both write the same marker.
- **Impact:** whether an unrelated PPE purchase happened changes the same unfiled obligation from 3,000c to as much as 45,000c.
- **Fix:** make one authority - e.g. always route through `advanceLabourComplianceNight` logic, creating the minimal state if needed - and have the finance pass only surface notices.
- **Positive regression:** an unfiled minimum-wage report is charged once, at the same amount with or without a PPE seam.
- **Negative regression:** the second pass in the same year must post 0.

### LCF-11 - The night-reserve bond is not escrowed and the on-call head is caller-declared

- **Evidence:** `src/farmbench/engine/labour-management.ts#setLabourReserve` stores `bondCents` after a cash check but posts nothing; `src/farmbench/tools/registry/labor.ts:1524-1585` and `resolveNightEmergency` spend cash and decrement the stored bond. `onCallHead` is accepted 0..10 without checking employed hands.
- **Impact:** the "funded bond" can be spent elsewhere and still "cover" an emergency, driving cash negative; a solo farm can roster a fictional head.
- **Fix:** post the bond to a restricted reserve account (and release on draw), or rename it to a credit ceiling; validate `onCallHead <= employed hands`.
- **Positive regression:** setting a 20,000c bond reduces spendable cash by 20,000c; a covered emergency draws it down with no second cash hit.
- **Negative regression:** with no employed hands, `onCallHead: 1` is refused.

### LCF-12 - The capacity readout overstates usable crew

- **Evidence:** `src/farmbench/engine/scheduler/capacity.ts:751-759` returns `slots = 1 + employed` whenever crew hours remain, while `src/farmbench/engine/scheduler/index.ts#availableOperatorIds` filters injured, ill, on-leave and exhausted hands.
- **Impact:** `get_action_capacity.schedulableCrew` can report hands that dispatch will refuse.
- **Fix:** derive the slot count from hands passing `workerAvailable` (keep all hands in the hours term if desired) and publish both numbers.
- **Positive regression:** with 5 hired and 2 injured, the readout reports 3 bindable hands plus 5 in the hours basis.
- **Negative regression:** an all-injured crew reports 0 bindable slots, not 10.

### LCF-13 - Same-day audit id collision is a harness crash

- **Evidence:** `src/farmbench/engine/task-assignments.ts#nextAuditId` is `IA-<year>-<day>-<count+1>` and `#appendInstructionAudit` trims to 200. After the 201st audit of a day the retained window starts at 2, so `count+1` repeats a retained id and the duplicate guard throws `RangeError`.
- **Impact:** a very busy day of assignment/re-instruction becomes a harness fault.
- **Fix:** allocate from the highest retained suffix (like `nextTaskId`) or a persisted high-water mark.
- **Positive regression:** 250 audits in one day produce unique ids and keep the newest 200.
- **Negative regression:** a duplicate id is still rejected.

### LCF-14 - Reviewed-bad tickets can pin the bounded task ledger

- **Evidence:** `src/farmbench/engine/task-assignments.ts#taskAssignmentRetirable` refuses a reviewed-bad ticket while `worker.withheldPayCents > 0` or `worker.reviewState === 'reviewed_bad'`. `withheldPayCents` has no release path for such a ticket (LCF-01), and the ledger bound is `FOUNDATION_BOUNDS.maxTaskAssignments` = 120.
- **Impact:** once full, `appendTaskAssignment` raises a validation error and new chores cannot be booked - agent-facing but capacity-limiting.
- **Fix:** fix LCF-01; additionally allow retiring reviewed-bad history once withheld cents are zero and keep the aggregate counters on the worker seam.
- **Positive regression:** after full release, the ticket retires at the next Night and a new chore books.
- **Negative regression:** a ticket still backing withholding is never retired.

### LCF-22 - `MANAGER_EXHAUSTED` names a recovery tool that cannot change availability

- **Evidence:** `src/farmbench/tools/registry/delegation.ts:58-61` and `src/farmbench/tools/registry/labor-performance.ts` return `enablingTool: 'set_worker_schedule'`, but `mutationToolArgKeys` drops `shiftHours`, `timeOffDays` and `housing` from that tool's provider schema, leaving only `worker_id` and `escalationContact`.
- **Impact:** an agent following the hint cannot restore the manager's availability; it can only set an escalation contact.
- **Fix:** keep the declared keys on `set_worker_schedule` (or add a `REQUIRED_TOOL_ARGS` entry) and name the exact argument in the refusal.
- **Positive regression:** `set_worker_schedule {worker_id, timeOffDays: 1}` is admitted and the manager recovers after the Night pass.
- **Negative regression:** an unknown worker id is still refused.

---

## Low

### LCF-15 - `schedulableCrewSlots` has no live caller

- **Evidence:** exported at `src/farmbench/engine/scheduler/capacity.ts:766-779` and through the public engine facet; dispatch uses `crewSlotsAfterReserves`.
- **Impact:** dead helper surface; readers may mistake it for the live slot authority.
- **Fix:** remove it or mark it advisory in its doc and route any consumer to `crewSlotsAfterReserves`.
- **Positive regression:** a source search finds no production caller, and the doc says so.
- **Negative regression:** a new caller must use the reserve-aware function.

### LCF-16 - `get_hire_market`'s declared `seasonPhase` is rejected at dispatch

- **Evidence:** `src/farmbench/tools/registry/labor.ts:888-898` declares it, but `src/farmbench/runner/tool-validation.ts#unsupportedToolArgs` has no per-tool surface for this tool and rejects the key; `index` is admitted through the common vocabulary and ignored by the handler.
- **Impact:** an advertised filter cannot be used; `index` is a silent no-op.
- **Fix:** add `get_hire_market` to `TOOL_ARG_KEYS_BY_NAME` with the keys the handler reads, and echo/remove `index`.
- **Positive regression:** `get_hire_market {seasonPhase: "harvest"}` returns the harvest pool.
- **Negative regression:** an unread key is rejected, not silently ignored.

### LCF-17 - Certification cooldown can store an invalid crop-year day

- **Evidence:** `src/farmbench/engine/workforce.ts:1124-1132` sets `nextAttemptDay = clock.day + 7` without wrapping; no invariant bounds it (`src/farmbench/engine/state/foundation-seams.ts:431`).
- **Impact:** a published `nextAttemptDay` of 366-372 is outside the crop-year calendar (the absolute comparison still works).
- **Fix:** normalize through `addInfoDays`-style absolute arithmetic and publish year/day pair consistently.
- **Positive regression:** a day-360 failure reports day 2 of the next year.
- **Negative regression:** the retry is still refused before the absolute cooldown.

### LCF-18 - The review backlog omits failed unreviewed tickets

- **Evidence:** `src/farmbench/engine/observe-views.ts:4563-4568` filters `status === 'accepted'` only.
- **Impact:** the tickets most in need of a reviewer (failed critical awaiting owner reopen) do not appear in `readiness.reviewBacklog`.
- **Fix:** include `failed` tickets with `reviewState === undefined` and label their status.
- **Positive regression:** a failed unreviewed critical ticket appears in the backlog with its id.
- **Negative regression:** a verified ticket does not.

### LCF-19 - A persisted `reviewState: 'unreviewed'` defeats the Night fail-closed

- **Evidence:** `src/farmbench/engine/delegation.ts:605-616` treats any defined review state as reviewed; the union in `foundation-seams.ts:491` admits `'unreviewed'`, which no writer sets.
- **Impact:** a legacy/corrupt critical ticket closes as `done` instead of failing closed.
- **Fix:** treat `'unreviewed'` exactly like `undefined` in `nightAutoVerify` and `advanceDelegationNight` (or remove the variant).
- **Positive regression:** an unreviewed critical ticket fails closed.
- **Negative regression:** a reviewed-ok ticket still auto-closes.

### LCF-20 - A merit raise can exceed the catalog wage band

- **Evidence:** `src/farmbench/tools/registry/labor.ts` `pay_bonus` calls `src/farmbench/engine/task-assignments.ts#raiseEffect` without re-checking the band enforced at hire.
- **Impact:** repeated raises can push a wage above the published band, making the band tool-only.
- **Fix:** clamp the raised wage to the worker's role band (or report the excess).
- **Positive regression:** a raise at the band maximum leaves the wage unchanged and reports the cap.
- **Negative regression:** a raise below the cap still applies.

### LCF-21 - The spray duty roster ignores employment and availability

- **Evidence:** `src/farmbench/engine/workforce.ts#advanceSprayStandingDuties` rotates listed assignees and docks reliability/morale on misses without a `careTaskBlocker`-style employment/availability check.
- **Impact:** a fired or injured hand stays on the roster and accrues incidents.
- **Fix:** filter assignees through `workerAvailable`/employed at booking and on rotation, or emit a roster-gap notice.
- **Positive regression:** firing a rostered hand produces a roster-gap notice and rotates to the next live hand.
- **Negative regression:** a rested live hand is still rotated deterministically.
