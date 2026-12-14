# Foreman - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-02-foreman.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the foreman exists as a worker role with a five-person span, a task allowlist, a blocked spray/harvest list and a revocable review policy in the engine, but the UI shows only a highlighted worker card: no span usage, policy chip, allowlist panel, autonomy dialog or review queue.

## What the prompt asks for

- Make the foreman a distinct supervisor, hired or promoted, with a span of five and a defined set of allowed tasks.
- Show blocked operations clearly: spray and harvest are not the foreman's to run.
- Make review authority explicit and revocable through a policy with a review threshold and an auto-verify switch.
- Teach fail-closed review: critical work without a review does not quietly complete.
- Keep the human side visible: wages, morale, no-show, injury and resignation affect the plan.
- Provide a foreman card with a policy chip, a delegation board, an allowlist panel, an autonomy dialog, a review queue, payroll, history and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hire or promote a foreman | partial | partial | no | `hire_worker` accepts role `foreman` (`src/farmbench/tools/registry/labor.ts:344-360`); `promote_worker` is a More-tools action (`labor.ts:773-825`); no guided foreman path exists |
| Foreman card with span usage and policy chip | partial | partial | no | `WorkerCard` highlights a foreman (`src/_astro/src/components/game/people-desk.tsx:196-209`), but shows no span, policy or auto-verify; `readiness.crew` already carries `spanUsed`, `spanLimit`, `reviewThreshold` and `autoVerify` (`src/farmbench/engine/observe-views.ts:4100-4116`) and the desk reads only training fields (`people-desk.tsx:565-572`) |
| Allowed vs blocked task lists before assignment | no | no | no | The allowlist and blocklist are engine constants (`src/farmbench/engine/delegation.ts:523-547`) and observations (`observe-views.ts:4234-4235`), but no panel shows them; the task wizard offers `spray` and `harvest_support` for any worker (`src/_astro/src/components/game/worker-task-wizard.tsx:11-27`) |
| Autonomy policy dialog with threshold and auto-verify | no | partial | no | `set_autonomy_policy` is a tool with a 0..1 threshold and a boolean (`src/farmbench/tools/registry/labor-performance.ts:69-115`; `src/farmbench/engine/worker-performance.ts:198-240`); no dialog explains the stops |
| Review queue with approve/reject and consequences | partial | partial | no | `verify_task` exists (`registry/delegation.ts:69-115`), and a generic task table lists tasks (`people-desk.tsx:887-955`), but there is no review lane, no score column and no approve/reject per task |
| Critical unreviewed work fails closed and is visible | no | no | no | `reviewBacklog` with `criticalUnreviewed` and task ids is projected (`src/farmbench/engine/observe.ts:2818-2823`); no UI renders it |
| Span of five enforced | no | partial | no | `FOREMAN_SPAN_OF_CONTROL = 5` (`delegation.ts:39`) and `SPAN_EXCEEDED` on assign (`delegation.ts:203-205`); no `3 / 5` indicator exists |
| Blocked spray/harvest explained with reassignment | partial | partial | no | The engine refuses through `foremanCanAssignOrder` (`delegation.ts:541-547, 722`) and alerts when a foreman supervises a spray/harvest order (`observe-views.ts:4372-4389`); the UI shows no lock or reason |
| Wages, morale, no-show, injury and resignation visible | partial | partial | no | The roster shows wage, fatigue and flags (`people-desk.tsx:648-726`; `src/_astro/src/game/crew-plan.ts:189-217`), morale is a badge (`people-desk.tsx:227-231`), and the resignation risk exists only in the engine (`src/farmbench/engine/crew-morale.ts:13-16`; `worker-performance.ts:374-395`) |
| Payroll card with penalties and premiums | no | partial | no | `PayrollBoardCard` lists hourly rates only (`people-desk.tsx:371-434`); overdue payroll penalties post in the night pass (`src/farmbench/engine/finance/payroll-night.ts:18-160`) with no UI |
| AI cockpit view of policy, approvals and refusals | no | no | partial | The AI screen is a job log (`src/_astro/src/islands/AIScreen.tsx`); refusals appear as codes in the log, not as a decision summary |
| Empty state explains when to hire a foreman | no | no | no | The crew surfaces say `No workers employed.` (`src/_astro/src/components/game/workforce-panel.tsx:57-59`); nothing mentions a foreman |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The trust dial is invisible.** `reviewThreshold` and `autoVerify` are persisted per worker seam (`worker-performance.ts:198-240`) and published (`observe-views.ts:4112-4115`), yet no chip, slider or summary shows them.
- **The span is invisible.** `directReports`, `spanUsed` and `spanLimit` are in the readiness projection (`observe-views.ts:4100-4112`) and unused by the client, so a full span is discovered only by a failed delegation.
- **The allowlist and blocklist are invisible.** A student can assign `spray` to a foreman in the wizard and only learn the rule from the refusal; the blocked alert (`observe-views.ts:4372-4389`) is never rendered.
- **No review queue.** In-review tasks mix into the general task table with no score, no approve/reject, and no ordering by criticality.
- **Fail-closed work is silent.** `criticalUnreviewed` is projected (`observe.ts:2818-2823`) and no surface warns that critical work will not complete without an owner or policy review.
- **The policy has a floor the UI never explains.** A foreman review needs `autoVerify` on and the score at or above the floor (`delegation.ts:324-340`); the tool's one-line description does not.
- **Payroll is shallow.** No penalty, premium or accrued pay is shown for a foreman, and no history of reviews passed or failed exists.
- **No foreman-specific empty state or suggestion.** The crew surfaces never suggest hiring a foreman when the owner's span or queue is tight.

## Proposed UX

- **Foreman card** in the Crew panel and People desk: name, role badge, `Span 3 / 5`, wage, morale band, fatigue, availability, and a policy chip reading `No review authority`, `Review from 60%` or `Auto-verify on`.
- **Allowlist panel** on the card: allowed chore chips (`water_round`, `records_filing`, `parts_run`, `forage_cut_check`, `feeding_assist`, `fence_patrol`, `ditch_mowing`, `lane_culvert_check`) and a blocked line `Spray, Harvest` with a lock and `Owner or operator must run these`.
- **Autonomy dialog:** a 0-100% slider with a sentence per stop (`Review work scored below this`), an auto-verify toggle with its floor explained (`Foreman reviews still need auto-verify on and a score at or above the floor`), and a summary `May approve: routine chores; may not approve: spray, harvest, critical failures`.
- **Review queue** as its own lane: task, worker, score, `Approve` and `Reject`, each with its consequence (`Approve completes and pays; Reject returns it to the worker`), critical items first and a `failing closed` badge with hours left.
- **Delegation board:** `Queued`, `Assigned`, `In review`, `Done`, with the foreman as manager and the owner as escalation.
- **Assignment sheet:** before opening the form, the chore list marks `Blocked for foremen` on spray and harvest, and `Allowed` on the nine chores.
- **Payroll card:** wage, accrued pay, late-pay penalty if any, and the morale note; no invented workers' comp number unless the engine reports one.
- **Empty state:** `No foreman. Hire one when your review queue is longer than your day.`
- **Primary flow:** promote or hire -> assign a routine task -> grant a 60% policy -> the queue clears -> a failed review returns the task -> coach or re-scope.

## Data and server needs

- Read the existing readiness fields in the client: `managerId`, `directReports`, `spanUsed`, `spanLimit`, `reviewThreshold`, `autoVerify`, `taskReviewScore` (`observe-views.ts:4100-4116`).
- Project `foremanAllowlist`, `foremanBlockedOperations` and `reviewBacklog` into a typed desk slice (`observe-views.ts:4234-4235`; `observe.ts:2818-2823`).
- Project per-task `reviewState`, `status`, `managerId`, `workerId` and score for the review lane (`registry/delegation.ts:82-90`; `delegation.ts:283-300`).
- Project payroll figures: accrued pay, penalties, `wagesPayableCents` and `payrollOverdueDays` (`payroll-night.ts:97-115`).
- Project morale band and resignation risk from `workerPerformanceReport` (`worker-performance.ts:374-395`).
- Return typed refusals (`FOREMAN_NOT_AUTHORISED`, `AUTONOMY_POLICY_BLOCKED`, `MANAGER_EXHAUSTED`, `SPAN_EXCEEDED`, `NOT_TASK_MANAGER`) with the enabling action (`registry/delegation.ts:100-115`; `delegation.ts:203-205, 298-340`).
- Add plain `CODE_TEXT` sentences for those codes (`src/_astro/src/game/language.ts:3-30`).

## Accessibility

- Keyboard path from the Crew panel to the policy dialog and the queue; the slider announces each stop as a sentence.
- Span and policy states use text plus icon, never colour alone.
- Units on wages (`¢/h`), hours (`h`) and money (`¢`), with tabular figures.
- The review queue is a real table with a caption and per-row action labels (`Approve TASK-1-32-2`).
- Reduced motion: no queue animation; the policy chip changes instantly.
- Tooltips define `span of control`, `review threshold`, `auto-verify` and `fail closed`, and each term is also in the glossary.

## Player mental model and learnability

- **Prerequisites:** the student has delegated a task and knows a task can be reviewed.
- **Likely misconception:** a foreman can approve anything. The foreman has a five-person span, a nine-chore allowlist, no spray or harvest, and no review authority until a policy is granted.
- **First success:** promote a hand, assign a routine chore, grant a review threshold, and watch the backlog clear.
- **Teaching order:** the foreman card and span, allowed versus blocked tasks, the autonomy policy, then the review queue and fail-closed work.
- **Safe practice:** the first policy is granted on routine chores while the owner can still review everything, so a wrong threshold costs little.

## Usability risks

- **Assigning spray or harvest to a foreman** - prevention: the blocked list shows both with a lock and reason before the form opens; recovery: `Reassign to owner or operator`.
- **Expecting a review without a policy** - prevention: the policy chip reads `No review authority`; recovery: the refusal links to `Grant review authority`.
- **Setting auto-verify without understanding the floor** - prevention: the dialog explains each stop and the floor in a sentence; recovery: change the policy at any time.
- **Assuming unreviewed critical work will finish** - prevention: the task shows `failing closed` with hours left; recovery: the queue lists it first.
- **Trusting a full span** - prevention: `5 / 5` on the card disables further assignment; recovery: `Release a report` or `Hire another foreman`.

## Emotional experience and pacing

- **Before:** relief at the idea of a right hand.
- **During:** the tension of deciding how much trust to hand over.
- **After:** satisfaction when the backlog clears; a sharp lesson when a review fails.
- **Peak and ending:** granting the policy and clearing the first backlog is the peak; the payroll card is the ending. Remove the feeling that delegation is a loss of control.

## Juice and feedback moments

- **Policy granted** (level 1): the chip changes from `No review authority` to `Review from 60%`; reduced motion: same; sound: none.
- **Review passed** (level 2): the task leaves the queue with a brief row collapse and the worker status updates; reduced motion: instant removal; sound: none.
- **Review failed** (level 1): the task returns to the worker with the reason and a `Reassign` link; reduced motion: same; sound: none.

## Open questions

- Is a 0-100% review threshold meaningful to a student, or should it be a plain risk level?
- Do students trust auto-verify once they understand the floor?
- Should blocked tasks be visible on the assignment sheet before the player tries, or is the refusal a better teacher?

## Acceptance criteria

- [ ] A student can hire or promote a foreman without reading JSON or a tool name.
- [ ] The span of five is visible and enforced with a reason.
- [ ] Allowed and blocked task lists are shown before assignment.
- [ ] Review authority is granted only through the policy dialog, with its effects explained.
- [ ] Without a policy, a review attempt is refused with the enabling action.
- [ ] Critical unreviewed work fails closed and is visible.
- [ ] Auto-verify only approves work at or above the configured score.
- [ ] Wages and morale effects are visible, and no premium is shown unless reported.
- [ ] The result appears in the journal/inbox and a refusal changes nothing.

## Core dependencies (out of scope)

- Span limits, the allowlist and blocklist, review scoring and the override floor are engine rules (`delegation.ts:36-39, 523-547`; `worker-performance.ts:198-240`).
- Wage bands and payroll penalties are engine and catalog values (`payroll-night.ts:18-160`).
- Morale, resignation and no-show probabilities are engine calibration (`crew-morale.ts:6-16`; `worker-performance.ts:374-395`).
- Injury seeding is engine-owned, and the foreman's life outside work is out of scope by design.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - crew readiness + worker cards
  - delegation board
- **Still open** (this report's own Gaps):
  - **The trust dial is invisible.** `reviewThreshold` and `autoVerify` are persisted per worker seam (`worker-performance.ts:198-240`) and published (`observe-views.ts:4112-4115`), yet no chip, slider or summary shows them. - still open
  - **The span is invisible.** `directReports`, `spanUsed` and `spanLimit` are in the readiness projection (`observe-views.ts:4100-4112`) and unused by the client, so a full span is discovered only by a failed delegation. - _likely addressed - verify_ (wave: "delegation board")
  - **The allowlist and blocklist are invisible.** A student can assign `spray` to a foreman in the wizard and only learn the rule from the refusal; the blocked alert (`observe-views.ts:4372-4389`) is never rendered. - still open
  - **No review queue.** In-review tasks mix into the general task table with no score, no approve/reject, and no ordering by criticality. - still open
  - **Fail-closed work is silent.** `criticalUnreviewed` is projected (`observe.ts:2818-2823`) and no surface warns that critical work will not complete without an owner or policy review. - still open
  - **The policy has a floor the UI never explains.** A foreman review needs `autoVerify` on and the score at or above the floor (`delegation.ts:324-340`); the tool's one-line description does not. - _likely addressed - verify_ (wave: "delegation board")
  - **Payroll is shallow.** No penalty, premium or accrued pay is shown for a foreman, and no history of reviews passed or failed exists. - still open
  - **No foreman-specific empty state or suggestion.** The crew surfaces never suggest hiring a foreman when the owner's span or queue is tight. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
