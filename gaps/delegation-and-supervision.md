# Delegation and supervision

> **Implementation status — Phase 1 (foundation):** the org graph, foreman role, bounded span, lifecycle fields, review tool, Night failure for critical unreviewed work, and readouts are implemented. See `lat.md/scheduler.md#Supervisor hierarchy`. Two-way blocker/clarification/refusal with re-instruction, `delegate_work_order` on the scheduler, foreman chore allowlists and owner capability gating are now implemented (deferred batch).

## Gap

Delegation looks rich on paper but is thin in execution. There is a real chore vocabulary — 14 kinds in `TASK_KINDS` (`night_check`, `lambing_watch`, `scouting_transect`, `water_round`/`water_rounds`, `records_filing`, `parts_run`, `forage_cut_check`, `feeding_assist`, `spray_guard`, `harvest_support`, `fence_patrol`, `ditch_mowing`, `lane_culvert_check`) with `TASK_KIND_SPECS` (base hours, skill floor, critical flag, escalation threshold) in `src/farmbench/engine/task-assignments.ts`. `scoreTaskInstruction` grades the actual instruction (word count, work-id mention), `rollTaskAttendance`/`noShowProbFor`/`reliabilityScoreFor` roll attendance, cover factors price liability, and `cdlGateForHaul` enforces licensing. `get_delegation_status` reports manager-to-worker records, and `scoreDelegationInstruction`/`persistDelegationRecord` store bounded evidence.

What already exists is a **one-day assignment record**, not a loop. `state.taskAssignments` (`TaskAssignmentState`) stores `kind`, `workerId`, `targetId`, hours, `yearIndex`/`day`, a `stopRule`, and an `instructionAuditId`. `hasTaskCover`/`unattendedLossCoverFactor`/`sprayGuardCoverFactor` price same-day cover; `reliabilityScoreFor` and `rollTaskAttendance` roll show-ups against the `workerSeams` reliability values; `assign_task` already rejects unemployed, fatigued (`>= 90`), or injured workers, calls `evaluateWorkSafety`, prices real hours/fatigue/pay, and charges `VAGUE_HOURS_MULTIPLIER = 1.5` for vague wording.

What is missing is the **execution and supervision layer**:

- a multi-phase lifecycle — the record is written once per day and is never accepted, progressed, reviewed, or later found wrong;
- an org hierarchy — `WorkerState.role` exists (`operator|field|livestock|logistics`) but there is no `managerId`, foreman role, span of control, or re-delegation;
- two-way communication (blockers, clarification requests, refusal of unsafe work);
- bounded worker autonomy across a day (order choice, mistakes, omissions beyond a single attendance roll);
- a supervisor review gate — unreviewed work is never discovered to be wrong later;
- delegated work orders on the scheduler, distinct from standalone chores.

The user's requirement: *"we only have 3 phases with multiple interactions, the system should be quite rich and not thin."* This proposal is about putting real state transitions inside those phases.

## Why this matters for the benchmark

The farmer cannot do everything personally. Agent quality should show up in *how it distributes and supervises work*: who it trusts with critical chores, whether it writes instructions specific enough to avoid mistakes, whether it reviews high-stakes work, and — because the farm starts with only the owner — whether and when it hires a supervisor and crew to extend its own span of control, or engages an external expert instead. Today those decisions collapse into a single instruction-quality score.

## Proposal

### 1. A delegated-task lifecycle

Extend the existing assignment seams rather than adding a parallel one: add lifecycle fields to `TaskAssignmentState`/`InstructionAuditState` (or a focused `delegation-state.ts` that references task ids) and an org-manager seam for standing reports. Tasks move through phases:

```ts
type DelegatedTaskState = {
  id: string;
  kind: TaskKind;
  assigneeWorkerId?: string;       // undefined until accepted; may be owner/hand/foreman/external
  assignedBy: 'owner' | 'foreman' | 'external';
  instruction: string;
  instructionQuality: number;      // from scoreTaskInstruction
  status: 'offered' | 'accepted' | 'in_progress' | 'done' | 'verified' | 'failed' | 'refused';
  progressHours: number;
  requiredHours: number;           // TASK_KIND_SPECS[kind].baseHours, scaled by area/head
  critical: boolean;
  dueDay: number;
  reviewState: 'unreviewed' | 'reviewed_ok' | 'reviewed_bad';
  blockers: readonly string[];
  outcome?: { quality: number; lossCents: number; notes: string };
};
```

Phase cadence (three interactive phases + Night):

- **Morning:** `assign_task` / `delegate_work_order` offers tasks; workers accept or refuse (gate on safety/certification); foreman may re-delegate.
- **Afternoon:** assigned tasks accrue progress against crew hours (`phaseCapacity`, `schedulableCrewSlots`); workers may raise blockers or request clarification.
- **Evening:** `verify_task` reviews completed critical work; unreviewed work is closed as `done` but not `verified`.
- **Night:** `rollTaskAttendance` runs no-shows; overdue tasks gain the existing nightly priority bump (`OVERDUE_BUMP_CAP`, `OVERDUE_AUTO_CANCEL_DAYS`, `lat.md/scheduler.md#Carry-over and resume`); quality outcomes settle.

### 2. The hierarchy is built by hiring, not given

**Starting state: the farm has exactly one worker — the owner (primary farmer).** There are no foremen, no farm hands, and no standing external staff. A hierarchy exists only if the agent builds it.

Model the org as an explicit, bounded graph in the `delegation` seam:

```ts
type OrgNode =
  | { id: 'owner'; kind: 'owner' }
  | { id: string; kind: 'hand'; skills: readonly TaskKind[]; skill: number; managerId: string }
  | { id: string; kind: 'foreman'; skill: number; span: number; managerId: string }
  | { id: string; kind: 'external'; expertise: 'vet' | 'contractor' | 'specialist';
      skills: readonly string[]; engagedDay: number; leadTimeDays: number; boundTaskId?: string };

type OrgEdge = { managerId: string; reportId: string };  // standing reports only
```

Three legal shapes, all reachable from the single-owner start:

1. **`[farmer → farm hands]`** — the default once hands are hired. The owner is every hand's manager: they delegate, answer blockers, and review critical work personally. No foreman cost, but the owner's supervision hours are the bottleneck.
2. **`[farmer → foremen → farm hands]`** — requires the agent to *hire* a supervisor (`hire_worker(role: 'foreman')` / `hire_foreman`) and then hire hands and place them under that foreman (`assign_report`). Each foreman has a bounded `span` (`FOREMAN_SPAN_OF_CONTROL`) and costs a premium wage plus its own supervision hours. It extends the owner's reach and absorbs day-to-day review, which only pays off once the crew is large enough.
3. **`[farmer → hired external people]`** — `call_vet` (`gaps/animal-care-expansion.md#2. Vet call / diagnosis task`), `hire_contractor` (`lat.md/machinery-labor.md#Contractor capacity`), and seasonal specialists (shepherd, shearer, AI technician, custom harvester) via `hire_specialist`. External nodes are engaged *per task*, not standing reports: they carry lead time, a price, and expertise, and the task is bound to them for its duration. You still verify their work — you are paying for competence, not acquiring a subordinate.

Mixed shapes are allowed and expected, e.g. `[farmer → foreman → hands]` for routine chores plus `[farmer → vet/contractor]` for one-off expert jobs.

**Supervision load is what makes org design a decision.** Every standing report edge consumes a manager's supervision capacity: `FOREMAN_SPAN_OF_CONTROL` for a foreman, an owner-specific `OWNER_SPAN_OF_CONTROL` reflecting the owner's limited hours. Over-spanning raises mistake probability and pushes critical work into `unreviewed`. The agent must decide when a foreman's wage is cheaper than the owner's time plus the losses from rushed review.

### 3. Foreman / crew lead (a hired role)

- There is no foreman at the start and no free promotion shortcut. The existing `hire_worker` validates roles against `operator|field|livestock|logistics`; adding `foreman` means extending that allowlist (and its schema fallback), then drawing from the same hiring market (`hireMarketCandidate`, `hireSurgeMultiplier`, `onboardingRampDays`). `FOREMAN_SKILL_MIN` gates eligibility. If `promote_foreman` is kept, it only reclassifies an already-hired, tenured hand and starts charging the premium that day — never a free flag toggle.
- Respect the existing **10-worker headcount cap** (`HEADCOUNT_EXCEEDED`): a hierarchy cannot be built without headcount, and span-of-control should be well under that so crew + foremen fit.
- A foreman costs a higher wage (`loadedWageCentsPerHour`, `lat.md/machinery-labor.md#Machinery wear`) and books its own supervision hours (`OVERHEAD_BASE_HOURS_PER_WORKER`-style reserve). Hands placed beneath it form the `[farmer → foreman → hands]` tree.
- Benefit: bounded `span` of N reports, reduced owner review hours, better instruction quality for sub-tasks, and lower error probability on critical chores. A small crew should not justify one; a large one should.
- Re-delegation is bounded: a foreman can assign only chore kinds in an allowlist and cannot re-delegate critical `spray_guard`/`harvest_support` without owner sign-off.
- If the agent never hires a foreman, nothing breaks — the owner simply remains manager of every hand (shape 1) and pays in hours.

### 4. Two-way communication and bounded autonomy

- **Worker → manager:** `report_blocker`, `request_clarification`, `refuse_unsafe` actions. A refusal is legitimate when the gate from `evaluateWorkSafety`/`binEntryAllowed`/`reiEntryOutcome` would block the owner too; the agent must then re-instruct or re-staff.
- **Manager → worker:** instructions are graded by `scoreTaskInstruction`/`MIN_INSTRUCTION_WORDS`/`mentionsWorkId`. Vague instructions lower execution quality and raise mistake probability; good instructions improve it and reduce `unattendedLossCoverFactor` liability.
- **Bounded autonomy:** within a day a worker may reorder non-critical tasks and choose a legal execution method, but cannot silently change a critical task's target, rate, or safety gate. Mistakes are seed-addressed draws weighted by skill, fatigue (`updateWorkerDay`), instruction quality, and whether a foreman supervised.
- Outcomes surface later: a bad unreviewed `scouting_transect` shows up as a wrong pest-pressure reading; a bad `spray_guard` job shows up as drift complaints (`applySprayDriftComplaints`, `lat.md/crop-operations.md#Interventions`). This makes review valuable without leaking hidden truth up front.

### 5. Delegated work orders on the same scheduler

This is the user's explicit ask — *"delegated work orders feeding the same scheduler."*

- Add `delegate_work_order(workOrderId, workerId|crewId, foremanId?)` that transfers a *queued* work order's operator from the owner to a qualified worker/crew.
- Reuse `operatorQualifiedForOperation`, certification gates, truck-slot limits, fatigue rules, and `selectNextQueuedOrder` (`lat.md/scheduler.md#Scheduling loop`) — the worker becomes the operator of record, and wear/fuel/posting still flow through the same scheduler (`runScheduler` posts fuel and wear to the ledger).
- Keep chores and work orders distinct but linked: a `harvest_support` chore can be the crew attached to a `harvest_crop` work order; `spray_guard` to a `spray_field` order.
- Preemption and carry-over (`preemptForHigherPriority`, `setResumeConditions`) apply unchanged — a worker-run order can be paused and resumed exactly like an owner-run one.

### 6. Tools and observation

- New/changed tools: `assign_task` (extended), `verify_task`, `report_blocker`, `request_clarification`, `refuse_unsafe`, `delegate_work_order`, `get_task_queue`, `hire_foreman` / `hire_worker(role: 'foreman')`, `assign_report`, `hire_specialist`, `get_org_chart`.
- External delegation reuses tools defined elsewhere and binds them to the same task records: `call_vet` (`gaps/animal-care-expansion.md`), `hire_contractor` (`lat.md/machinery-labor.md#Contractor capacity`). They set `assignedBy: 'external'` and a `boundTaskId` instead of creating a standing report edge; the node is released when the task closes.
- `get_delegation_status` extends with per-task lifecycle, manager, review state, blockers, and reliability. `get_org_chart` exposes the standing tree (owner → foremen → hands) and currently engaged externals — all things a farmer would know. Add `get_work_orders` filters for operator/crew.
- `buildObservation` (`lat.md/tools.md#Observations`, `src/farmbench/engine/observe.ts`) adds a compact "crew board": standing reports, span headroom, open and overdue tasks, unreviewed critical work, no-shows, and engaged externals with lead time. Cap notice volume.

## Accelerators already in the repo

- `lat.md/engine-support.md#Timing and task assignment` — `TASK_KIND_SPECS`, `scoreTaskInstruction`, `gradeTaskWork`, `rollTaskAttendance`, cover factors, `cdlGateForHaul`.
- `lat.md/machinery-labor.md#Hiring, morale, and comp` — `WorkerState`, `workerAvailable`, `settleWorkerPay`, `moraleBand`, `trainWorker`, `hireMarketCandidate`, `onboardingRampDays`, `workersCompClaimCents`.
- `lat.md/scheduler.md` — work orders, capacity, qualification, carry-over, `runScheduler`.
- `lat.md/runner-scripts.md#Delegation and detection` — `scoreDelegationInstruction`, `persistDelegationRecord` (evidence side; do not duplicate).
- `lat.md/machinery-labor.md#Contractor capacity` — `bookContractor`, `contractorQuotedRateCents`, `cancellationPenaltyCents`, `reputationAdjustedContractorCapacityPct` (the external-contractor node); `gaps/animal-care-expansion.md#2. Vet call / diagnosis task` (the external-vet node). Seasonal specialists use the same `hireMarketCandidate`/`hireSurgeMultiplier` pool as hands.
- `lat.md/tools.md#Dispatcher sessions` — budgets, idempotency, transactional `invokeBatch`, telemetry (`sessionOperatorTelemetry`).

## Implementation guide

### Where to start

- Read `lat.md/engine-support.md#Timing and task assignment`, `lat.md/machinery-labor.md#Hiring, morale, and comp`, and `lat.md/scheduler.md` (Work orders, Capacity, Scheduling loop, Carry-over and resume).
- `src/farmbench/engine/task-assignments.ts` — `TASK_KIND_SPECS`, `scoreTaskInstruction`, `planChore`, `rollTaskAttendance`, `noShowProbFor`, `reliabilityScoreFor`, `hasTaskCover`, cover factors.
- `src/farmbench/engine/state/foundation-seams.ts` — `TaskAssignmentState`, `InstructionAuditState`, `WorkerSeamState`, `TASK_KINDS`.
- `src/farmbench/tools/registry/labor.ts#assign_task` (order ~48.5) and `src/farmbench/tools/registry/scheduler.ts`.
- `src/farmbench/engine/labor.ts#WorkerState` / `#updateWorkerDay`; `src/farmbench/engine/labor-system.ts`.
- `src/farmbench/engine/scheduler/work-orders.ts` (`WORK_ORDER_OPERATIONS`, `selectNextQueuedOrder`) and `scheduler/index.ts#runScheduler` (`operatorQualifiedForOperation`).
- `src/farmbench/runner/phase-advance.ts` and `src/farmbench/engine/observe.ts`.

### Build sequence

1. Extend `TaskAssignmentState` with optional lifecycle fields (status, assignedBy, managerId, progressHours, requiredHours, reviewState, blockers) — or add a sibling `delegation` record keyed by `taskId`. Keep old one-day records valid.
2. Add an org seam: `managerId?` on a `WorkerSeamState` extension, extend `hire_worker` valid roles with `foreman` (and its schema fallback), store `span`. Derive `OWNER_SPAN_OF_CONTROL` and `FOREMAN_SPAN_OF_CONTROL` constants.
3. Advance lifecycle in the phase pipeline: offer in Morning, progress in Afternoon against crew hours, review in Evening, attendance/overdue in Night. Prefer extending `phase-advance.ts` over adding a tick system.
4. Add `delegate_work_order` by setting the scheduled order's operator to a qualified worker/crew; reuse `operatorQualifiedForOperation`, truck-slot and fatigue rules.
5. Register new tools (`verify_task`, `assign_report`, `hire_foreman`, `hire_specialist`, `get_org_chart`, `get_task_queue`) in the labor/scheduler groups with schemas and dry-run where mutating; extend `get_delegation_status`.
6. Add the compact "crew board" to `buildObservation` (open/overdue/unreviewed/no-show/span headroom).

### Implementation considerations

- **Owner is not an employee.** `W-owner` is synthetic; `assign_task` only looks up `labour.workers`. Owner-executed work stays on the scheduler/`W-owner` path; do not add the owner to the roster.
- **Respect the 10-worker headcount cap** (`HEADCOUNT_EXCEEDED`) and keep spans well under it.
- **Reuse, don't fork, the evidence path:** `scoreDelegationInstruction`/`persistDelegationRecord` already store bounded records — extend them instead of adding a second audit trail.
- **Determinism:** attendance already draws under the `'labor'` stream. New mistake/refusal/review draws need their own `RNG_STREAMS` entry addressed by seed/day/phase/task id.
- **Bounded history:** cap task and audit records (mirror `ANIMAL_PAGE_LIMIT`/`MOVEMENT_RECORD_CAP` caps) and keep the crew board compact for the prompt budget.
- **Schema aliases:** new tool args go through `TOOL_ARG_ALIASES`/fallbacks; keep snake_case compatibility.

### Test hooks

- Unit: lifecycle transitions across the three phases; span overflow raises mistake probability; critical task cannot verify without a review record.
- Integration: flat `[farmer → hands]` vs `[farmer → foreman → hands]` changes owner review hours and wage cost; delegated work order consumes the same fuel/wear as owner-run.
- Determinism: same seed produces the same attendance/review outcomes.
- Golden: a run with no hires is unchanged.

## Neutrality, determinism, and tests

- **Neutral scoring:** delegation itself earns no score. It changes outcomes only through hours saved, quality of work, mistakes, and wages paid. `runAdvancedSystemsExploitChecks` must still show delegation neutrality.
- **Determinism:** attendance, mistakes, and refusals draw from a dedicated `RNG_STREAMS` entry (`delegation`), addressed by seed/day/phase/task id. Foreman/crew assignment is canonical and hash-ordered.
- **Invariants:** the org starts with the owner as the only node; every standing node has exactly one `managerId`, the graph is acyclic, and the owner has no manager; a foreman's direct reports `<= span`; an external node is bound to exactly one active task and is released with it; `assignedBy` matches the assignee's node kind; exactly one assignee per accepted task; `progressHours <= requiredHours`; critical tasks cannot close as `verified` without a review record; no task references a nonexistent worker; bounded record caps like `ANIMAL_PAGE_LIMIT` and `MOVEMENT_RECORD_CAP`.
- **Tests:** the agent cannot delegate to a foreman or hand before one is hired; the flat `[farmer → hands]` org works and consumes owner review hours; hiring a foreman and reassigning hands creates the two-level tree and reduces owner hours at a real wage cost; span overflow raises mistakes and unreviewed critical work; a vet/contractor external task binds, bills (including lead time and cancellation), verifies, and releases; vague instruction increases mistakes; refusal of unsafe work blocks the task until re-instructed; delegated work order consumes the same capacity/fuel/wear as an owner-run one; unreviewed work causes a later detectable loss; no-show and overdue carry-over; dual-basis NAV reconciles and exploit bots still fail to profit.
