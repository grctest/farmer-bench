# Worker illness and reassignment - gameplay UX prompt

> Adapted from `prompts/testing_prompts/04-worker-illness-reassignment-farmer.md`. Focus: the Guided Farm experience of a hand falling ill and the day being re-planned without losing or duplicating work.

## Player fantasy

You are the farmer who runs a small crew and treats them like people: when someone is sick, you notice, you cover their work, and nothing on the farm falls through the cracks. The fantasy is *a day that absorbs a sick day*: the absence is a real constraint, the reassignment is legible, and the work is neither lost nor done twice.

## Goals

- **The illness is fair**: for a fixed seed, onset is deterministic and the same run shows the same absence - the player can rely on a replay.
- **The absence is bounded and remembered**: the hand is unavailable for a stated, persisted number of days, and returns on the day the game said.
- **Assignment respects availability**: assigning work to the ill hand is refused without changing the order, and the refusal says who is unavailable and until when.
- **Reassignment is clean**: the order moves to another qualified hand as one transaction - no duplicate completion, no lost progress, no double wage.
- **Recovery restores**: the Night pass clears an expired absence and the hand returns with their status and notice updated.
- **The record is consistent**: notices, worker status and the state summary agree across the illness and recovery ticks.

## Where it appears

- **Guided Farm:** People desk (crew roster with status chips), the Work orders queue (assignment drawer), the day recap notice when a hand falls ill, and the reassign suggestion card.
- **Manual:** the workforce and scheduler tool group - assignment forms with worker pickers, the absence record, and the order's history - brief.
- **AI cockpit:** the rejection code for an unavailable assignment, the reassignment call and its delta, and the worker-status read - brief.

## Core loop

1. **Notice** a crew status chip turning to "sick until day N" and the affected orders appearing in the "needs a hand" list.
2. **Choose** an order to cover and a replacement from the qualified hands who are free.
3. **Confirm** the reassignment, with a preview of the wage change and the order's remaining work.
4. **See** the order continue (not restart), the ill hand excluded, and the notice in the journal.
5. **Plan** the rest of the week with the absence on the calendar, and get a recovery notice when the hand returns.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read a worker's status | People desk | worker | available, sick until day N, or recovering |
| Assign an order | Work orders | order, worker | accepted if qualified and available; refused otherwise |
| Try to assign to the ill hand | Work orders | order, ill worker | refused; the order is unchanged |
| Reassign to another hand | Work orders | order, replacement | the order moves; progress and wage are handled once |
| Pause and requeue | Work orders | order | the order waits with a reason |
| Read the absence record | People desk | worker | onset day, duration, expected return |
| Dismiss a recovery notice | Journal | notice | the hand's status returns to available |

- **Control specificity:** the assignment drawer's worker control is a single grouped select (Available / Sick / Off shift), the replacement is chosen from qualified hands only, and the order picker lists orders by crop and field in words - never a worker or order id.
- **Bounds, units and defaults:** the reassign preview defaults to the first qualified free hand, the wage delta carries a dollar unit and pay period, and the return day is shown as a date plus a countdown ("day 22 - in 3 days").
- **Picker over id:** the ill hand is picked from the roster by name and role, and the order from the queue by its plain-word summary.

## Screens and panels

- **Crew roster:** one row per hand with a status chip (available, sick, recovering), the skills, and the orders assigned today.
- **Assignment drawer:** the order, the required skill, and the hands sorted by fit; unavailable hands are visible but disabled with the reason and the return day.
- **Refusal card:** "Jordan is sick until day 22. The order was not changed. Pick another hand or wait." with both choices.
- **Reassign preview:** the order, the old and new hand, the wage delta, the remaining work that carries over, and a note that nothing is duplicated.
- **Absence record:** onset, duration and expected return, with the source (a seeded Night roll) described honestly in words.
- **Recovery notice:** "Jordan is back. Availability restored on day 22." linking to the roster.
- **Empty state:** "Everyone is healthy today. Absences will appear here with their return day."

## Feedback and consequences

- **Before commitment:** the reassign preview names the wage change and confirms the order's progress carries over.
- **After commitment:** the roster and queue update, and the journal records who was ill, who took over, and that the order was not duplicated.
- **Warnings:** an order with no qualified free hand is flagged with the soonest availability.
- **Never hide:** an absence that was extended, a wage that posted for both hands, or a status that disagrees with the order history - each is surfaced, and an unknown duration stays an honest unavailable state.
- **In-dialog receipt:** the reassign dialog keeps its receipt - order, old hand, new hand, one wage line, progress carried - until dismissed, with a "view order history" link that shows the single completion.
- **Deal visible before commitment:** the confirm is preceded by a one-block deal: remaining work that carries over, the wage before and after, and the day the order will now finish - the same figures the receipt repeats.

## Progression and unlocks

- **Day 1:** the roster and a single hand; illness appears only after the first hire.
- **Early:** the assignment drawer teaches availability with a simple refusal.
- **Mid:** reassignment across orders, and the wage preview.
- **Later:** multi-day absences, overlapping illnesses, and the choice to hire a replacement hand.
- **Across seasons:** the record shows how often the crew was short and how the farm coped.

## Failure and recovery

- "Jordan is sick until day 22. This order needs a hand with the pruning skill." -> qualified hands list.
- "No qualified hand is free today. The order can wait until day 22 or you can hire a temporary hand." -> wait, or hire.
- "The reassignment would double the wage for this order." -> preview shows why and offers to pause the first hand.
- "The hand's status says available but the order history says absent." -> the inconsistency is reported, not hidden.
- After any refusal the order keeps its state and progress.

## Workers and automation

Illness is a staffing constraint the player manages: the roster shows who is out, the scheduler shows what needs covering, and the player decides whether to wait, reassign, or hire. Nothing is silently rerouted to an anonymous pool.

## Accessibility and comfort

- Keyboard path through the roster and the assignment drawer; focus returns to the order after a refusal.
- Status is icon + text + color: available, sick, recovering - never a red dot alone.
- The return day is a date and a relative count ("in 3 days"), both shown.
- Reduced motion: no shake on refusal; the card settles once.
- Wage numbers in tabular figures with the pay period named.
- Keyboard path: the drawer opens with focus on the order summary, arrow keys move through the grouped worker list (disabled sick hands are still announced with their return day), Enter confirms, Escape closes and returns focus to the queue row.
- At 360 px the roster row stacks the status chip under the name, the drawer is a bottom sheet with sticky confirm, and no table scrolls horizontally; touch targets are 44 px and axe is clean with the drawer open.

## Player mental model and learnability

- **Prerequisites:** work takes a person and a skill, and people can be unavailable.
- **Likely misconception:** that reassigning restarts the order or pays twice. The correction: the preview shows the carried-over progress and the single wage.
- **First success:** cover a sick hand's order and see it finish on the same day it would have.
- **Teaching order:** status chip -> refusal -> reassign -> absence record -> recovery notice.
- **Safe practice:** Practice mode; reassignment is reversible by pausing the order, and nothing is lost.

## Usability risks

- **The order silently duplicates** - prevention: the preview states "progress carries over; no second completion"; recovery: the order history shows one completion.
- **The ill hand is assigned anyway** - prevention: the hand is disabled with the reason; recovery: the refusal keeps the order unchanged.
- **The wage double-posts** - prevention: the preview shows one wage line; recovery: the payroll receipt is linked.
- **The return day is misread** - prevention: the date and the countdown are both shown; recovery: the absence record is the single source.
- **A sick hand appears in the list as simply missing** - prevention: sick hands stay in the list, disabled, with "sick until day 22" written under the name; recovery: the refusal card names the hand and keeps the order unchanged.
- **An unknown absence duration is read as zero days** - prevention: when the Night roll has not published a duration, the chip reads "return day not yet known", not "0 days"; recovery: the absence record updates when the engine posts it.

## Emotional experience and pacing

- **Before:** a calm routine, with care for the crew.
- **During:** a small problem-solving beat - who is out, who can cover, what it costs.
- **After:** relief that the day absorbed the absence; fairness when the hand returns on time.
- **Peak and ending:** the peak is the order completing under its new hand with no loss; the ending is the recovery notice. Remove blame from the ill hand - the card is about coverage, not fault.

## Juice and feedback moments

- **Illness notice** (level 2): a calm amber card names the hand, the day, and the orders affected; reduced motion: static card; sound: one low note, opt-in.
- **Order reassigned** (level 1): the queue row shows the new hand and the unchanged progress; reduced motion: static row; sound: none.
- **Recovery** (level 3): the roster chip flips to available and the calendar clears the absence, once; reduced motion: static flip; sound: a short warm chime, opt-in.

## Open questions

- Should an absence ever last long enough to force a hiring decision, or is that a different feature?
- Do students learn more from a refusal or from a disabled option with the reason visible?
- Should illness be a seeded roll the player can replay, or a scenario the teacher sets?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A fixed seed produces the same onset and the same return day on replay.
- [ ] Assigning to an ill hand is refused and leaves the order unchanged.
- [ ] Reassignment moves the order once: one completion, one wage.
- [ ] Recovery restores availability on the stated day and updates the notice.
- [ ] Any disagreement between status, history and notices is surfaced, not hidden.
- [ ] No worker id, order id or tool name appears on the roster or drawer; hands and orders are picked by name and summary.
- [ ] The reassign preview shows carried-over progress, the wage before/after with its pay period, and the new finish day before the confirm; the receipt repeats them.
- [ ] Sick hands are disabled in place with a visible reason and return day, and the default replacement is never a disabled option.
- [ ] The 360 px drawer is a one-column bottom sheet with no horizontal overflow and axe reports no serious or critical violations.

## Core dependencies (out of scope)

- The seeded Night roll that causes illness and the absence duration are engine authority; the UI displays them.
- Availability gating and scheduler assignment are engine behavior; the UI shows the verdict.
- Wage and ledger effects are finance-system settlement; the UI reconciles them.
- Worker injuries beyond the operational staffing scope (owner illness, household, succession) are out of scope.
