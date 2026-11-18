# Gap 08 — Delegation depths: authority, rosters, and operator choice

**Priority: P0** · Kind: management & delegation

Delegation is one of FarmBench's most developed agent-facing systems: supervisor hierarchy
with span limits, `assign_report`/`verify_task`, blocker/clarify/refuse/reinstruct messages,
`delegate_work_order`, worker performance scoring with coaching and warnings, autonomy policy
(review threshold + autoVerify), instruction-quality grading, night fail-closed review, and a
rich one-off chore surface (`night_check`, `lambing_watch`, `water_round`, `spray_guard`,
fence/ditch/lane chores…). This doc covers the **second-order delegation features** that are
still absent — the things a real foreman can do that the current foreman cannot.

Verified absent: no `spendLimit`/`approvalThreshold`/`budgetAuthority` handlers; no
`recurringTask`/`standingTask`/`dutyRoster` handlers; no `operatorAssign`/`chooseOperator`
path (scheduler auto-assigns qualified operators).

## What exists today (do not rebuild — build *on* it)

- Org chart, span of control, hire-built foreman tree, task lifecycle review with night
  fail-closed (`lat.md/scheduler.md` §Supervisor hierarchy).
- One-off chore assignment with instruction grading, no-show/reliability rolls, fatigue and
  pay (`lat.md/engine-support.md` §Timing and task assignment,
  `lat.md/machinery-labor.md` §Labor).
- Worker performance: rolling quality score, coach/warn, autonomy policy
  (`lat.md/machinery-labor.md` §Worker performance and coaching).
- Hiring, onboarding ramp, morale, training, workers' comp, night emergency cover
  (`lat.md/machinery-labor.md` §Hiring, morale, and comp).
- Certifications: `sprayer_applicator`, `cdl`, `equipment_training` at hire; training can
  earn certifications ("a certification can be earned, not just hired" —
  `src/farmbench/engine/labor.ts`); CDL renewal clinic appears as an info event
  (`lat.md/environmental-systems.md` §Worker safety).
- Scheduler qualification gates and daylight/fatigue rules
  (`lat.md/scheduler.md` §Scheduling loop).
- Safety certifications gating dangerous work (`lat.md/environmental-systems.md` §Worker
  safety).

## What is missing

1. **Spending/authority budgets per manager.** A foreman can be given a review threshold but
   not a dollar limit: nothing stops delegated work from incurring unbounded cost, and the
   agent cannot practice *bounded trust* (approve small spend, escalate large spend).
2. **Recurring duty rosters.** Chores are one-offs; real delegation is standing assignments
   ("Miguel: waterers and parlor mornings; Sam: evening pen check"). Care ledgers record
   herd-level coverage (`lat.md/community-welfare.md` §Animal care) but are not attributed
   to workers on a rotating roster, and no attendance/reliability rolls run against standing
   duties — only against one-off tasks.
3. **Explicit operator and machine selection for work orders.** The scheduler assigns any
   qualified operator; the agent cannot choose *person X on machine Y* for an order, so
   skill-based assignment quality (a skilled operator reduces harvest loss —
   `lat.md/machinery-labor.md` §Machinery wear) is unreachable as a decision.
4. **Skill-sensitive care outcomes.** Worker skill floors gate task assignment, but care
   outcomes (milk grade/SCC, egg breakage, lambing assist success) are not documented as
   responding to the assigned worker's skill — so "hire better people for this job" has
   limited downstream effect beyond hours/cost.
5. **Certification lifecycle depth.** Renewal cadences are thin (one CDL clinic event),
   there is no exam cost/failure path for new certs, no WPS annual refresher gate for the
   spray crew, and no food-safety/HACCP cert that gates processing work (see
   [06-food-safety-plans-and-recall.md](06-food-safety-plans-and-recall.md)).
6. **Cross-phase handoff notes for workers.** Agent memory covers the agent; workers only
   carry bounded messages on individual tasks (`lat.md/scheduler.md` §Supervisor hierarchy).
   A foreman's running shift notes (what happened on night shift, what to watch today) do
   not exist as a first-class surface.

## Why this matters for agentic evaluation

- **Trust-but-verify under constraints**: spend limits + review thresholds + performance
  scores make delegation a measurable control loop. Today the agent can only review
  *everything* or (via autoVerify) *almost nothing*; budgets add the middle gear real
  managers use, and give validity gates a richer delegation-quality signal
  (`lat.md/runner-scripts.md` §Difficulty, conduct, and stewardship).
- **Multi-agent scheduling**: rosters + explicit operator choice turn the crew from a
  fungible capacity number into an assignment problem — scheduling with people, the hardest
  version of the task the scheduler already does for machines.
- **Compounding consequences**: skill-sensitive outcomes mean hiring/training decisions made
  in month 1 pay off (or not) in month 8 — long-horizon credit assignment for management
  actions.

## Implementation sketch

- **Spend authority**: `spendLimitCents?: number` on the worker seam
  (`lat.md/state-seams.md` §Herds, community, and compliance — worker seam fields);
  finance tools invoked under a delegated foreman context check the limit and return an
  `APPROVAL_REQUIRED`-style result code (`lat.md/error-model.md` §Tool result codes);
  `set_spend_limit` tool beside `set_autonomy_policy`
  (`lat.md/machinery-labor.md` §Worker performance and coaching).
- **Recurring rosters**: optional `standingDuties` seam (duty kind, interval, assignee
  rotation, last-done day); a roster pass (day or Night) materializes due duties as
  attributed care events — reusing `CARE_TASK_SPECS` intervals
  (`lat.md/community-welfare.md` §Animal care) — and rolls attendance with existing
  `rollTaskAttendance` reliability (`lat.md/engine-support.md` §Timing and task assignment).
  Uncovered duties feed the existing neglect/duty-coverage checks.
- **Operator/machine choice**: optional `preferredOperatorId`/`machineId` on work-order
  activation; scheduler honors the preference when the operator is free/qualified/fatigued,
  else falls back with a notice — selection modifiers (skill → loss/quality multipliers)
  applied at settlement via the existing harvest-loss/quality paths
  (`lat.md/crop-operations.md` §Harvest losses and field history).
- **Skill-sensitive care**: thread assigned-worker skill into collect/milk/handling
  settlement factors (pattern: `sprayGuardCoverFactor` in
  `lat.md/engine-support.md` §Timing and task assignment), keeping runs without assigned
  workers unchanged (presence-gated, `lat.md/design-decisions.md` §Realism behind data
  presence).
- **Certifications**: `certifications` table already on workers; add renewal-day fields,
  `attempt_certification` tool (cost + seeded pass/fail on a `labour.cert` RNG stream), and
  expiry gating in `operatorQualifiedForOperation`
  (`lat.md/scheduler.md` §Scheduling loop).
- **Handoff notes**: bounded `shiftNotes` entry list on the worker seam surfaced in
  `get_task_queue`/`get_org_chart` reads, capped like memory entries
  (`lat.md/agent-memory.md` §Memory sections).
- **Invariants**: delegation-state validator extensions for budgets/rosters
  (`lat.md/invariants.md` §Foundation and extra — `assertDelegationState`).

## Lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/scheduler.md` §Supervisor hierarchy | The delegation core every extension plugs into |
| `lat.md/machinery-labor.md` §Worker performance and coaching | Autonomy policy precedent for `set_spend_limit` |
| `lat.md/engine-support.md` §Timing and task assignment | Instruction grading, attendance rolls, cover factors |
| `lat.md/community-welfare.md` §Animal care | Care ledgers to attribute onto rosters |
| `lat.md/scheduler.md` §Capacity / §Scheduling loop | Where operator/machine preference is honored |
| `lat.md/tool-catalog.md` §Machinery and labor | Registration point for new delegation tools |

**Absence check**: `rg '(spendLimit|approvalThreshold|budgetAuthority|recurringTask|standingTask|dutyRoster|operatorAssign)' src/*.ts` → no hits; one-off chores and org-chart review remain the delegation surface.
