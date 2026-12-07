# Foreman stages 9–12: duties, failures, observation, economics

Evidence setup: seed 42, current ruleset, opening `standard`, horizon 365. Runtime not re-probed.

## Stage 9 — Foreman duties and interactions with systems

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Allowlisted chores reach engines | `planChore` → chore handlers (`task-assignments.ts:764-1006`) | source-verified |
| Water/livestock/records chores | `TASK_KIND_SPECS` (`task-assignments.ts:59-169`) | source-verified |
| Standing duty execution | `advanceStandingDuties` (`workforce.ts:644-806`) | source-verified |
| Observation of span/delegation | `orgChart`/`delegationView` (`delegation.ts:108-142`), `get_org_chart`/`get_task_queue` (`registry/delegation.ts:117-159`) | source-verified |

Allowed chores route through the shared chore planner into their systems; the org chart and task
queue disclose manager, direct reports and review state. Whether `buildObservation` surfaces the
foreman's blocked operations and next enabling tool is only partly evident from the tool
descriptions (blocked ops are explained on `assign_task`/`delegate_work_order`).

**Verdict: partially functional** (discovery is present, but not every gate is echoed in a single observation).

## Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| No-show probability | `noShowProbFor` (`task-assignments.ts:438-445`) | source-verified |
| Attendance roll | `rollTaskAttendance` (`task-assignments.ts:531-568`) | source-verified |
| Injury | `rollInjury` (`labor-system.ts:211-276`) | source-verified |
| Quit | `resignationRisk` + lottery (`labor-system.ts:856-888`) | source-verified |
| Failed review | `advanceDelegationNight` marks `failed` (`delegation.ts:453-463`) | source-verified |
| Blocked operation | `FOREMAN_NOT_AUTHORISED` (`delegation.ts:704-706`) | source-verified |
| Full span | `SPAN_EXCEEDED` (`delegation.ts:199-205`) | source-verified |

Each failure path is specific and non-destructive: no-show consumes the day's chore at reduced pay
(`workforce.ts:719-787`), injury/quit flip availability, a failed review withholds escrowed pay
(`delegation.ts:355-364`), blocked/span reject with codes. No path mints cash.

**Verdict: fully functional.**

## Stage 11 — Observation, status and next enabling tool

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Org tree | `get_org_chart` (`registry/delegation.ts:117-131`) | source-verified |
| Task lifecycle | `get_task_queue` (`registry/delegation.ts:133-158`) | source-verified |
| Policy refusal guidance | `verify_task` returns `enablingTool: 'set_autonomy_policy'` (`registry/delegation.ts:104-112`) | source-verified |
| Performance report | `workerPerformanceReport` (`worker-performance.ts:329-365`) | source-verified |

Refusals name the closing gate and an enabling tool, so recovery does not require hidden state.
Morale/fatigue are visible through the performance report and capacity readouts.

**Verdict: fully functional.**

## Stage 12 — Economics, invariants and repeatability

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Wage and comp costs | `settleWorkerPay`, `workersCompPremiumCents` (`labor-system.ts`, `labour-management.ts`) | source-verified |
| Review throughput vs owner-only | `advanceDelegationNight` auto-verify (`delegation.ts:447-463`) | source-verified |
| Durable seams | `workerSeams` persisted in state (`foundation-seams.ts`) | source-verified |
| Invariants | `assertStateInvariants` (`state/invariants.ts`) | source-verified |

Delegated review lets a foreman clear critical work at Night when `autoVerify` and the score floor
pass, where an owner-only farm would leave it for the owner; that is a structural throughput gain.
Foreman wages, payroll penalties, comp premium and morale-driven retention are all real cash/morale
effects. Two-season durability is by construction (seams are persisted and validated) but was
**not re-probed**.

**Verdict: partially functional / not fully verified.** Technical support is real; economic
viability is not established from one seed and the runtime second-season path is unprobed.
