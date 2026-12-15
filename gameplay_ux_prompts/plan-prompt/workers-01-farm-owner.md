# Farm owner - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-01-farm-owner.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the farmer, and your own hours are the most flexible - and the most limited - resource on the farm. You want to feel the day run out: twelve hours of your own work, free but finite, then the choice between hiring help and letting something wait.

## Goals

- Make the owner a real worker: always on the crew, never hired or fired, never paid a wage, with hours and fatigue that actually run out.
- Teach the daily budget: a 12-hour cap, fatigue rising with hours, and overtime tracked but unpaid.
- Make supervision first-class: the owner reviews and delegates, with a span of control that limits how many people can report directly.
- Show the owner's certification exemption clearly - you can drive and spray without hired-worker certificates - without leaking it to hired staff.
- Keep the books honest on an owner-only farm: labour is real, but its cash cost is zero.

## Where it appears

- **Guided Farm:** the owner card pinned first in the crew panel, a day-budget ring in the top bar, suggestion cards ("You are at 10 of 12 hours - delegate the evening chores"), journal and inbox.
- **Manual:** `Crew` panel -> Owner detail; `More Tools` -> `Labour` for `hire_worker`, `delegate_work_order`, `verify_task`, `set_autonomy_policy`, `coach_worker`, `warn_worker`; payroll view.
- **AI cockpit:** a `Crew` job view listing the owner's hours, assignments, delegations and reviews.

## Core loop

1. **Read** the owner card at the start of the day: 0 of 12 hours, fatigue low, span 1 of 10, any queued work.
2. **Take** an assignment yourself or delegate it to a hired worker.
3. **Confirm** with the time preview: hours this task will consume and the hours left after.
4. **Run** the day; the ring fills and fatigue rises as work completes.
5. **Review** the evening: verify delegated tasks, hand off what is left, or accept the overtime band and its fatigue cost.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Assign yourself | Work queue or map | Task | Adds the owner to the work order |
| Delegate work | Task card | Worker, task | Moves the task to a worker under the owner |
| Verify task | Review queue | Task, approve/reject | Credits owner review, completes or returns work |
| Hire worker | Crew panel | Role, skill, wage, shift | Adds a hired worker |
| Set autonomy policy | Worker detail | Review threshold, auto-verify | Grants review authority |
| Coach / warn worker | Worker detail | Worker, note | Changes performance state |
| View span | Owner card | - | Direct reports and the cap |

- **Assignment and hire controls:** the worker field in `Delegate work` is a picker grouped by availability (available, tired, injured, off today) with the reason on each disabled row; wage is a ¢/h number bounded by the posted band with the band shown inline, and shift is a 1-12 h stepper defaulting to 8.
- **Defaults and bounds:** `Assign yourself` preselects the owner and today's queue; the hours preview is bounded by the 12-hour cap and shows hours left before confirm, and no field asks for a worker id as text.

## Screens and panels

- **Owner card:** avatar, `Owner - unpaid`, hours today as a ring `7 / 12 h`, fatigue band, current task, span `4 / 10`, and a list of direct reports.
- **Day planner:** a timeline of the owner's day blocks with drag-free buttons `Take`, `Delegate`, `Queue`.
- **Delegation board:** tasks by status (`queued`, `assigned`, `in review`, `done`) with the responsible worker and the owner as reviewer.
- **Payroll table:** hired workers with wages and deductions, and an owner row reading `0¢ - owner's own labour is unpaid` (never a wage expense).
- **Worker availability list:** who is available, injured, ill or on a machine, with `Reassign` actions.
- **Owner detail tabs:** Overview, Tasks, Delegation, Certifications, Hours & fatigue, History.
- **Empty state:** "No hired workers. You are the whole crew - hire help when your hours run out."

## Feedback and consequences

- **Before assignment:** hours cost, fatigue after, and the work left today.
- **After assignment:** the ring fills, the journal records the task, and the inbox gets a result when it completes.
- **Warnings:** over 8 hours (fatigue note), at 12 hours (cap reached), span nearly full, a worker unavailable for a task you queued, overtime band entered.
- **Never hide:** that owner overtime is tracked but not paid, or that a worker's injury changed the plan.
- **Deal visible before commitment:** the confirm block reads hours this task, hours left after, fatigue before → after and who else could take it; owner labour shows `No cash moves - your hours are unpaid` rather than an empty cost line.
- **In-dialog receipt:** after an assignment, delegation or verification, the dialog stays on the result - task, worker, hours charged, fatigue after, payroll effect - with `Do another` and `Done`; the ring and journal duplicate it.

## Progression and unlocks

- **New player:** the owner works alone; the tutorial teaches taking and completing one task.
- **Mid game:** the first hire unlocks delegation and the span indicator; the first illness teaches reassignment.
- **Later:** foremen, autonomy policies, and mastery badges ("Ran a season on your own hours", "Never overbooked yourself").

## Failure and recovery

- `You have reached the 12-hour cap - work beyond it enters overtime and raises fatigue.` -> `Delegate` or `Stop for today`.
- `Your span is full (10 direct reports).` -> `Queue with a foreman` or `Release a report`.
- `This worker is injured today.` -> `Reassign to another qualified worker`.
- `You cannot delegate supervision of your own work.` -> `Choose a different task`.
- `The worker lacks the certification for this task.` -> `Train` or `Assign someone else`.
- A refused assignment changes no hours and no work state.

## Workers and automation

- The owner is the root of the org chart and the final reviewer; a foreman can take over routine review once trusted.
- An owner-only farm shows all chores as owner work; the plan queue suggests what to drop or delegate when hours run low.
- AI mode: the cockpit shows how the model spent its own hours versus hired hours.

## Accessibility and comfort

- Keyboard path from the crew panel to any assignment; the day ring has a numeric label.
- Hours, fatigue and span use text and icons, not colour alone.
- Units on hours (`h`), wages (`¢/h`) and money.
- The span list is a real list with counts.
- Reduced motion: the ring updates without animation.
- Tooltips explain "span of control", "overtime band" and "unpriced labour".
- At 360 px the payroll and availability tables reflow to cards with no horizontal overflow; `Take`, `Delegate` and `Queue` keep 44 px targets.
- Axe serious/critical clean on the owner panel and the assignment dialog; the ring's accessible name is its visible value ("7 of 12 hours, 5 left"), not a bare percentage.

## Player mental model and learnability

- **Prerequisites:** the student knows work takes hours and that the crew panel assigns tasks.
- **Likely misconception:** the owner is free, so the owner should do everything. The owner's hours are free in cash but capped at 12, and fatigue and the supervision span limit what one person can carry.
- **First success:** take one task as the owner, watch the day ring fill, then delegate the next task and see a hired worker's hours move instead.
- **Teaching order:** the day ring and hours, taking a task, the 12-hour cap and fatigue, the first hire, then delegation and span.
- **Safe practice:** the tutorial day has a few small chores and no wage cost, so the student can experiment with taking and delegating.

## Usability risks

- **Overbooking the owner past 12 hours** - prevention: the ring shows hours left and the overtime band warning appears at the cap; recovery: `Delegate` or `Stop for today`.
- **Expecting a wage expense for owner labour** - prevention: the payroll row reads `0¢ - owner's own labour is unpaid`; recovery: the ledger explanation shows why no cash moved.
- **Delegating past the span** - prevention: the span `10 / 10` indicator sits on the owner card; recovery: `Queue with a foreman` or `Release a report`.
- **Assuming a queued task will run while a worker is injured** - prevention: the worker availability list marks injured workers; recovery: `Reassign`.
- **Overtime hours shown as settled pay** - prevention: the preview labels overtime `estimate - unpaid for the owner` and shows the fatigue after; recovery: the evening ledger posts the settled hours.
- **`Delegate` disabled by a full span with no reason on the face** - prevention: the button states `Span full (10 of 10)` with `Queue with a foreman` beside it; recovery: release a report and the button re-enables.

## Emotional experience and pacing

- **Before:** ownership and energy at the start of a day.
- **During:** the day ticking away, with a real choice between hands-on work and supervision.
- **After:** satisfaction when the evening review clears; honesty when overtime cost fatigue.
- **Peak and ending:** the evening review is the ending. Remove the feeling that the owner is a free worker.

## Juice and feedback moments

- **Task completed** (level 1): the day ring advances and the journal line posts; reduced motion: instant ring; sound: none.
- **12-hour cap reached** (level 1): the ring turns to the overtime band with a plain fatigue note; reduced motion: same; sound: none.
- **First hire** (level 2): the worker card joins the crew list and the span count updates; reduced motion: instant card; sound: none.

## Open questions

- Does the 12-hour cap feel like a fair day or an arbitrary wall?
- Should fatigue be a band only, or also a projected hours penalty?
- Is the unpaid-owner payroll row clear without an accounting lesson?

## Acceptance criteria

- [ ] A student can run an owner-only day without reading JSON or a tool name.
- [ ] The owner always appears on the crew and cannot be hired, fired or promoted away.
- [ ] The 12-hour cap and fatigue are visible and enforced.
- [ ] Owner labour appears as unpaid in payroll and mints no wage expense.
- [ ] The certification exemption is explained and does not apply to hired workers.
- [ ] Span of control is visible and blocks further delegation when full.
- [ ] An injured worker's queued task can be reassigned.
- [ ] Every assignment and refusal appears in the journal.
- [ ] The owner's ring and payroll row show `unpaid`, never a missing wage read as zero cost of labour.
- [ ] The assignment preview shows hours before → after and fatigue before → after, labelled as an estimate until the day settles.
- [ ] `Delegate` and `Hire` are never disabled without a written reason and a next action.
- [ ] Owner panel and assignment dialog are axe clean, keyboard-complete with Escape and focus return, and overflow-free at 360 px.
- [ ] A test names the behaviour: the owner cannot be hired or fired, the span blocks the 11th report, and a refusal changes no hours.

## Core dependencies (out of scope)

- Wage bands, fatigue coefficients, span limits and the hour cap are engine rules.
- Qualification and certification logic is engine code; the UI shows the outcome.
- Worker injury and illness are seeded by the engine; the owner's own health is out of scope by design.
- Off-farm income and NAV treatment are engine scoring.
