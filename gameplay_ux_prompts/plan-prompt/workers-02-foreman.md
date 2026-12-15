# Foreman - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-02-foreman.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You cannot be everywhere, so you hire a right hand. You want to feel the trust dial: how many people report to the foreman, which jobs they may touch, and exactly how much review authority you hand over - and to see that authority earn its keep without ever letting spray or harvest slip through unreviewed.

## Goals

- Make the foreman a distinct supervisor, not just another worker: hired or promoted, with a span of five and a defined set of allowed tasks.
- Show blocked operations clearly: spray and harvest are not the foreman's to run.
- Make review authority explicit and revocable: a policy with a review threshold and an auto-verify switch.
- Teach fail-closed review: critical work without a review does not quietly complete.
- Keep the human side: wages, morale, no-show, injury and resignation all affect the plan.

## Where it appears

- **Guided Farm:** crew panel foreman card with span usage and a `Review authority: not granted` chip, a delegation board, suggestion cards ("Grant your foreman review authority to clear the backlog"), journal and inbox.
- **Manual:** `Crew` panel -> Foreman detail (Overview, Tasks, Autonomy, Review queue, Payroll, History); `More Tools` -> `Labour` and `Delegation` for hire/promote, policy, verify and coach.
- **AI cockpit:** a `Crew` job view with the foreman's assignments, policy, reviews and any `not authorised` refusal.

## Core loop

1. **Hire or promote** a foreman when the owner's span or review queue gets tight.
2. **Fill the span**: assign up to five direct reports and allowed tasks.
3. **Grant** review authority with a threshold and auto-verify, reading what each means.
4. **Work** the queue: the foreman reviews delegated tasks; critical work waits until reviewed.
5. **Adjust** after a failed review or a busy week: coach, re-scope, or take the authority back.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Hire foreman | Crew panel | Role, skill, wage, shift | Adds a foreman worker |
| Promote to foreman | Worker detail | Worker | Changes the role to foreman |
| Assign task | Task card | Task, foreman | Binds allowed work |
| Set autonomy policy | Autonomy tab | Review threshold, auto-verify | Grants review authority |
| Review task | Review queue | Approve / reject | Completes or returns the task |
| Coach / warn | Worker detail | Note | Changes performance |
| Fire foreman | Worker detail | Confirm | Removes the worker with notice |

- **Autonomy dialog controls:** the threshold is a bounded 0-100% slider with a step and a sentence per stop; auto-verify is a toggle whose floor is stated, off by default, and `Grant` stays disabled until the summary of what it authorises has been shown.
- **Picker over id:** the task and worker fields in `Assign task` and `Review task` are pickers of allowed tasks and current reports with scores and availability, never typed ids; wages are ¢/h numbers bounded by the role band.

## Screens and panels

- **Foreman card:** name, role `foreman`, span `3 / 5`, wage, morale band, fatigue, availability, and the policy chip (`No review authority`, `Review from 60%`, `Auto-verify on`).
- **Task allowlist panel:** allowed task chips (water rounds, records filing, parts run, forage check, feeding assist, fence patrol, ditch mowing, lane/culvert check) and a blocked list (spray, harvest) with a lock icon and reason.
- **Autonomy dialog:** a threshold slider 0-100% with a sentence per stop ("Review work scored below this"), an auto-verify toggle with its floor explained, and a summary of what the foreman may approve.
- **Review queue:** task, worker, score, `Approve` / `Reject`, and the consequence of each.
- **Payroll card:** wage, penalties, workers' comp premium, morale effect.
- **History:** assignments, reviews passed and failed, policy changes.
- **Empty state:** "No foreman. Hire one when the owner's review queue is too long."

## Feedback and consequences

- **Before assigning:** whether the task is allowed or blocked, span left, and the foreman's availability.
- **Before granting policy:** exactly what the threshold and auto-verify will authorise.
- **After a review:** the task's result, the journal entry and the worker's updated status.
- **Warnings:** span full, review backlog growing, foreman fatigue high, morale low, policy unset while critical work waits.
- **Never hide:** that spray and harvest cannot be delegated to this worker, or that an unreviewed critical task is failing closed.
- **Deal visible before commitment:** the autonomy dialog prints in plain sentences what the threshold and auto-verify will authorise before `Grant`, including what stays owner-only (spray, harvest, quarantine release).
- **In-dialog receipt:** after granting a policy or passing/rejecting a review, the dialog keeps the result - policy chip, score, task, worker, next state - with `Review another` and `Done`; the journal duplicates it.

## Progression and unlocks

- **New player:** the foreman option appears after the first two hired workers.
- **Mid game:** autonomy policy unlocks as the review queue grows.
- **Later:** multiple foremen, coaching, and mastery badges ("Cleared a review backlog", "No critical task failed closed").

## Failure and recovery

- `This foreman is not authorised to review - grant an autonomy policy first.` -> `Grant review authority`.
- `Spray and harvest cannot be assigned to the foreman - assign them to the owner or an operator.` -> `Reassign`.
- `The span is full (5 reports).` -> `Release a report` or `Hire another foreman`.
- `The review failed - the task is returned to the worker.` -> `Reassign` or `Coach`.
- `The foreman did not show up today.` -> `Reassign the queue`.
- `The foreman resigned.` -> `Hire a replacement`; the span and queue are shown.
- Refusals keep the task queued and change no cash.

## Workers and automation

- The foreman is the first layer of automation of your own review time: the policy decides how much.
- A foreman can supervise operators and field hands but never the owner.
- AI mode: the cockpit shows whether the model granted a policy, what it approved and what it rejected.

## Accessibility and comfort

- Keyboard path from the crew panel to the policy dialog and the queue.
- Span and policy states use text and icons.
- The threshold slider announces each stop as a sentence.
- Units on wages and hours; tabular figures.
- Reduced motion: no queue animation.
- Tooltips for "span of control", "review threshold", "auto-verify" and "fail closed".
- At 360 px the allowlist/blocked chips and the review queue reflow to one column with no horizontal overflow; the slider, toggle and queue buttons keep 44 px targets.
- Axe serious/critical clean on the foreman card and autonomy dialog; the slider's accessible name and value text match the visible stop sentence.

## Player mental model and learnability

- **Prerequisites:** the student knows tasks can be delegated and reviewed, and has hired at least two workers.
- **Likely misconception:** a foreman can approve anything. The foreman has a five-person span, a task allowlist, and no review authority until a policy is granted.
- **First success:** promote or hire a foreman, assign a routine task, grant a review threshold, and watch the review backlog clear.
- **Teaching order:** the foreman card and span, allowed versus blocked tasks, the autonomy policy, then the review queue.
- **Safe practice:** the first policy is granted on routine chores with the owner able to override, so a wrong threshold costs little.

## Usability risks

- **Assigning spray or harvest to the foreman** - prevention: the blocked list shows spray and harvest with a lock and reason; recovery: `Reassign` to the owner or an operator.
- **Expecting a review without a policy** - prevention: the policy chip reads `No review authority`; recovery: the refusal links to `Grant review authority`.
- **Setting auto-verify without understanding the floor** - prevention: the dialog explains each slider stop and the floor in a sentence; recovery: change the policy at any time.
- **Assuming unreviewed critical work will finish** - prevention: critical tasks show as failing closed; recovery: the review queue lists them first.
- **A missing review score read as 0 and auto-approved** - prevention: unscored work shows `Not scored` and never satisfies auto-verify; recovery: it queues for a human first.
- **The autonomy dialog trapping focus with unsaved changes** - prevention: Escape closes it with a discard guard; recovery: focus returns to the policy chip with the old value intact.

## Emotional experience and pacing

- **Before:** relief at the idea of a right hand.
- **During:** the tension of deciding how much trust to hand over.
- **After:** satisfaction when the backlog clears; a sharp lesson when a review fails.
- **Peak and ending:** granting the policy and clearing the first backlog is the peak; the payroll card is the ending. Remove the feeling that delegation is a loss of control.

## Juice and feedback moments

- **Policy granted** (level 1): the chip changes from `No review authority` to the threshold text; reduced motion: same; sound: none.
- **Review passed** (level 2): the task leaves the queue and the worker status updates; reduced motion: instant queue change; sound: none.
- **Review failed** (level 1): the task returns to the worker with the reason and a Reassign link; reduced motion: same; sound: none.

## Open questions

- Is a 0-100% review threshold meaningful to a student, or should it be a plain risk level?
- Do students trust auto-verify once they understand the floor?
- Should the blocked tasks be visible on the assignment sheet before the player tries?

## Acceptance criteria

- [ ] A student can hire or promote a foreman without reading JSON or a tool name.
- [ ] The span of five is visible and enforced.
- [ ] Allowed and blocked task lists are shown before assignment.
- [ ] Review authority is granted only through the policy dialog, with its effects explained.
- [ ] Without a policy, a review attempt is refused with the enabling action.
- [ ] Critical unreviewed work fails closed and is visible.
- [ ] Auto-verify only approves work above the configured score.
- [ ] Wages post once and morale/no-show effects are visible.
- [ ] The result appears in the journal/inbox and a refusal changes nothing.
- [ ] The autonomy dialog states, before `Grant`, what the threshold and auto-verify authorise and what remains owner-only.
- [ ] An unscored task reads `Not scored` and is never auto-verified; a policy grant ends in a receipt with the new chip.
- [ ] The threshold slider is bounded 0-100 with a sentence per stop and a keyboard path on every stop.
- [ ] Foreman card and autonomy dialog are axe clean, Escape-safe with focus return, and overflow-free at 360 px.
- [ ] A test names the behaviour: no policy means the review is refused with the grant action, and spray/harvest cannot be assigned.

## Core dependencies (out of scope)

- Span limits, allowlist/blocklist, review scoring and the override floor are engine rules.
- Wage bands, payroll penalties and workers' comp are engine and catalog values.
- Morale, resignation and no-show probabilities are engine calibration.
- Injury seeding is engine-owned; the foreman's life outside work is out of scope by design.
