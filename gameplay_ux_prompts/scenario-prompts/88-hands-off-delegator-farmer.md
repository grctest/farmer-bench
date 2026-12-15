# Hands-off delegator farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/88-hands-off-delegator-farmer.md`. Focus: the Guided Farm experience of running a small crew by calibration - setting a foreman's autonomy, review thresholds and auto-verification, then trusting the dial and paying for it when it is wrong.

## Player fantasy

You are the owner who should not be in every field. You build a small, trustworthy chain of command - a foreman you promoted, a review threshold you set, an auto-verify switch you chose to trust - and then you watch the farm run without you. The fantasy is confident delegation: you feel the tension of letting go, the pleasure of seeing routine work close itself correctly, and the sober lesson when blind trust costs you a withheld paycheck or a reworked task.

## Goals

- **See the org before you delegate**: who supervises whom, the task queue, the review backlog, each worker's quality and reliability, delegation quality, spend authority and your own hours.
- **Build a bounded hierarchy**: promote or hire a foreman, assign reports, and be refused cleanly when a span limit, a cycle or a role check blocks you.
- **Set the autonomy dial deliberately**: bind a review threshold (0 to 1) and an auto-verify choice to an employed foreman, with a plain explanation of what each threshold means in practice.
- **Delegate real work**: assign tasks and delegate work orders with worker employment, fatigue, qualification, manager authority, task allowlists and spend limits all validated, and with a clear approval path when the foreman must ask.
- **Close the review loop**: verify, request clarification, refuse or reinstruct a task, coach or warn a worker, and see each outcome move the worker's rolling scores.
- **Learn from failure**: when an unreviewed failure happens, see the notice, the withheld pay and the performance consequence, and recover without blame.
- **Compare trust levels**: a season summary that puts calibrated autonomy next to blind trust.

## Where it appears

- **Guided Farm:** a People desk with an **Org chart** panel, a **Task queue** with review states, a **Delegation policy** card (threshold slider, auto-verify switch, foreman selector), a **Review inbox**, a **Spend authority** strip, and suggestion cards when the backlog grows. Journal and inbox carry each outcome.
- **Manual:** the delegation and labour tools - `get_org_chart`, `get_task_queue`, `get_delegation_status`, `set_autonomy_policy`, `assign_task`, `delegate_work_order`, `verify_task`, `reinstruct_task` - as schema-driven forms with worker and order pickers. Brief here.
- **AI cockpit:** a delegation job view listing policy changes, delegated orders, auto-verifications and rejected calls with codes. Brief here.

## Core loop

1. **Notice** the Org chart and task queue: who reports to whom, what is waiting for review, how many tasks auto-verified last night, and any amber delegation-quality chip.
2. **Choose** one lever: promote or assign, move the threshold, turn auto-verify on or off, assign or delegate a task, or review one item.
3. **Confirm** after a preview: for policy changes, what would have auto-verified last night at the new threshold; for delegation, the worker, order, hours, spend and risk.
4. **See** the result: a review state change, a journal line, pay or withheld pay, and the updated delegation-quality number.
5. **Plan** the next calibration - usually after a failed review or at the next peak - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect the org | People desk > Org chart | - | Supervisors, reports, spans, and the owner's own capacity |
| Promote or assign | Org chart > worker row | Worker, role, manager | Creates a supervisor link if role, span and cycle checks pass |
| Set autonomy policy | Delegation policy card | Foreman, threshold 0-1, auto-verify | Persists the policy that Night review uses |
| Assign a task | Task queue > Assign | Worker, chore, hours | Queues the task after employment, fatigue and qualification checks |
| Delegate a work order | Task queue > Delegate | Foreman, order, spend | Hands the order to a foreman within authority; may return "approval required" |
| Review a task | Review inbox > item | Outcome, note | Verifies, requests clarification, refuses or reinstructs; updates rolling scores |
| Coach or warn | Worker row > Coach | Worker, message | Bounded coaching or warning that affects performance with limits |
| Set spend limit | Spend authority strip | Foreman, limit | Caps what the foreman can commit without approval |

- **Policy controls:** the foreman selector lists only employed foremen (others disabled with the reason "not employed"); the threshold is a slider with a numeric readout, labelled stops and keyboard steps, defaulted to the last saved value; auto-verify is a switch whose on state names what it will cover ("routine tasks above the threshold").
- **Task and delegation pickers:** worker choices stay listed when unavailable with the reason (off shift, unqualified, exhausted); order is a picker with its hours and spend; hours are bounded by the order and the worker's remaining capacity; spend is bounded by the foreman's authority and shows the headroom after.

## Screens and panels

- **Org chart:** a small tree - owner at the top, foremen, workers - with a span count on each node and a red badge on a blocked link; clicking a node opens its worker card.
- **Delegation policy card:** a foreman selector, a threshold slider with labeled stops ("auto-verify only near-certain work" at high values, "review almost everything" at low values), an auto-verify switch, and a one-line "last night this would have auto-verified 6 of 9 tasks" preview.
- **Task queue:** rows with state chips (proposed, queued, in progress, awaiting review, blocked, done), a delegated-by tag, and a "needs you" filter.
- **Review inbox:** one card per item with the task, worker, foreman's note, the review score, and the four outcomes as buttons.
- **Spend authority strip:** each foreman's limit, today's committed spend, and a bar showing headroom.
- **Delegation-quality panel:** one number per foreman with a band and a short trend line, plus the counts behind it (verified, reworked, refused, failed).
- **Empty state:** "No foreman yet. Hire or promote one to start delegating; until then you review every task yourself."

## Feedback and consequences

- **Before commitment:** the policy preview ("at 0.7, last night's 9 tasks would auto-verify 6, review 3"); the delegation preview (worker, order, hours, spend against authority, and whether the foreman must ask you); the review preview (what outcome does to the worker's rolling score).
- **After commitment:** journal lines such as "Delegated harvest block B to foreman Ana - 2.4 hours, $96 within her $250 authority"; "Auto-verified 6 tasks at threshold 0.7; 1 was reworked"; "Task T-118 failed review: pay withheld $34".
- **Warnings:** review backlog over a day; a foreman at the spend limit; delegation quality falling two nights in a row; an unreviewed failure about to be posted.
- **Never hide:** that a task was auto-verified rather than human-reviewed, the withheld amount, or the difference between reliability, performance and delegation quality.

- **In-dialog receipt:** a policy change, delegation or review ends with a receipt: the old and new threshold with the night's projection, or the delegated order with hours and spend, or the review outcome and its score effect - plus `Do another`; the task queue row changes state on the same screen.
- **Deal before commitment:** the delegation preview holds the foreman's authority, today's committed spend and the worker's remaining hours beside the order's needs; the policy preview shows what last night would have auto-verified at the new value before the slider is confirmed.

## Progression and unlocks

- **New player:** the owner works alone; the first task review is manual; delegation tools stay locked until a real hire exists.
- **Mid game:** promote a foreman, assign one report, and try a conservative threshold; watch the review inbox shrink without quality dropping.
- **Later:** two foremen with different policies, spend limits, coaching, and a comparison of trust levels in the season summary.

## Failure and recovery

- "You cannot make a worker their own supervisor." -> the org chart keeps the old link and highlights the cycle.
- "Foreman Ana has reached her $250 spend limit. Raise it or approve this order yourself." -> an approve action in the same card.
- "This order is blocked: harvesting needs a qualified operator." -> a link to assign a qualified worker or hire one.
- "Task T-118 failed review after auto-verify. Pay withheld $34; coaching suggested." -> the task card keeps the failure and the recovery actions.
- "No review happened last night: the policy is set but the foreman is injured." -> the policy card shows why.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- The foreman is the automation: the desk shows what the foreman decided, what was auto-verified, what was escalated, and what was refused, each with a reason.
- The scheduler owns execution; the player sees the work order move from proposed to queued to in progress, and reassignment notices when a hand is unavailable.
- Urgent cover for an unavailable worker appears as a work order with an urgency premium and its prerequisites, never as a silent skip.

## Accessibility and comfort

- Full keyboard path: People desk -> Org chart -> policy card -> threshold slider (arrow keys, step announcements) -> confirm; focus is trapped and restored.
- The threshold slider has a numeric value, a text meaning, and keyboard increments; it is never color-only.
- Units and tabular figures: "0.7", "2.4 hours", "$34 withheld", "$250 authority".
- Delegation-quality trend has a text summary and a table toggle.
- Reduced motion stops the tree and bar animations; the settled state appears immediately.
- 8th-grade copy; "autonomy", "threshold", "auto-verify" and "withheld pay" are explained on first use.
- Keyboard: the threshold slider takes arrow keys with step announcements and Home/End to the stops, and the preview text is a live region so a keyboard user hears the projected count; Escape closes each dialog with a discard guard and returns focus to the card that opened it.
- 360 px: the org chart, policy card and review inbox stack to one column with no horizontal overflow, the org tree scrolling vertically only; 44 px targets on outcome buttons and the slider handle; axe has no serious/critical violations on the People desk and with the policy dialog open.

## Player mental model and learnability

- **Prerequisites:** a boss can hand work to someone else; that person may get it right or wrong; trust has to be earned; a worker has hours and limits.
- **Likely misconception:** that auto-verify means "no one checked". The correction is a visible "auto-verified by policy 0.7" tag on every such task, and a review sample the player can always open.
- **First success:** set one conservative policy, see the backlog shrink, and verify one auto-verified task yourself to confirm it was right.
- **Teaching order:** manual review first, then promote a foreman, then assign one report, then a low threshold, then auto-verify on routine work only, then coaching after a failure.
- **Safe practice:** practice mode with a forgiving crew; policy changes are reversible; a task can be reinstruced rather than abandoned.

## Usability risks

- **The threshold is read as a quality score** - prevention: the slider labels say what it does ("auto-verify above this confidence"), not "quality"; recovery: the preview shows the night's outcome at the new value.
- **Auto-verified work is mistaken for unreviewed work** - prevention: every auto-verified task carries a tag and a link to the policy that passed it; recovery: the sample-review action.
- **A withheld paycheck is blamed on the worker** - prevention: the task card ties the withholding to the failed review and shows the review score; recovery: coaching and reinstruction.
- **A delegation number is trusted without its basis** - prevention: the delegation-quality panel always expands to the counts behind it; recovery: the trend table.
- **The threshold preview is read as a guarantee of the night** - prevention: it says "would have" and the receipt reports what actually happened; recovery: the delegation-quality counts reconcile the difference.
- **Auto-verify is switched on with no visible scope** - prevention: the switch states what it covers and the sample-review link; recovery: the policy receipt lists the tasks it passed.
- **A spend refusal is silent** - prevention: "approval required" appears with the limit and the amount; recovery: raise the limit or approve in the same card.

## Emotional experience and pacing

- **Before:** cautious ownership - I want this to run without me, and I am not sure it will.
- **During:** a calm, watchful tension while the backlog moves and the foreman's decisions come in.
- **After:** quiet pride when a night auto-verifies cleanly; a sober beat when one fails, followed by a clear recovery.
- **Peak and ending:** the peak is a fully auto-verified night with zero rework; the ending is the season summary that shows what calibrated trust earned against blind trust. Remove anxiety without information: every silent skip must become a named notice.

## Juice and feedback moments

- **Policy applied** (level 1): the threshold notch snaps and the "last night" preview updates in place; reduced motion: instant value; sound: none.
- **Night review settles** (level 2): the auto-verified count ticks up while the review inbox count ticks down, ending on the settled numbers; reduced motion: final counts; sound: a soft stamp, opt-in.
- **Failed review** (level 2): an amber card holds the task and the withheld amount with both numbers visible; reduced motion: static card; sound: one low note, opt-in.
- **Foreman promoted** (level 3): the org chart grows a node and the delegation desk unlocks with a short summary of what changed; reduced motion: static tree; sound: a warm short chord, opt-in.

## Open questions

- Does a 0-1 threshold mean anything to a student, or does it need three named trust levels (cautious, balanced, trusting) that map to numbers underneath?
- How many tasks should a night auto-verify before the player stops believing they were checked - and does a mandatory sample review help?
- Should delegated work ever be completely invisible to the player, or is there always a line in the daily digest?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Delegation controls are locked until a real hire exists, and the lock states why.
- [ ] A threshold change previews how many of last night's tasks would have been auto-verified at the new value.
- [ ] Every auto-verified task is labeled as such and can be opened for a sample review.
- [ ] A blocked delegation states the specific guard (span, cycle, role, spend, qualification) and the next valid action.
- [ ] Withheld pay is tied on screen to the failed review that caused it.
- [ ] Reliability, performance and delegation quality are shown as distinct numbers with their counts.
- [ ] The org chart cannot show a supervisor link the state does not have.
- [ ] Each stage (org, policy, delegation, review, failure recovery) has a player-facing surface with an enabling action.
- [ ] No raw tool name, JSON, task id or worker id appears on the desk; tasks read by their chore and worker by name, with an id only as secondary text.
- [ ] The threshold is bounded 0-1 with step, default and a text meaning; hours are bounded by capacity; spend by authority; each number is unit-labelled.
- [ ] The policy preview shows last night's outcome at the candidate value and the current policy beside it before the change is confirmed.
- [ ] Policy, delegation and review each end in an in-dialog receipt with `Do another`, and the queue row updates on the same screen.
- [ ] An unavailable worker is listed with its reason; the auto-verify switch names its scope.
- [ ] The desk and policy dialog render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a threshold change previews the projected auto-verify count and the receipt reports the actual count, and a delegation over the spend limit returns "approval required" with the limit shown.

## Core dependencies (out of scope)

- Review-score math, threshold interaction with criticality, span limits, spend-authority caps and Night failure ordering are engine rules; the UI displays their outcome and never recomputes them.
- Whether auto-verification can run without an owner present, and how a critical override is decided, are engine authority; the UX shows the decision and its reason.
- Withheld-pay amounts and coaching bounds are engine/settlement truth.
- If the engine does not publish a per-night auto-verify projection, the preview shows "no projection available" instead of an invented count.
