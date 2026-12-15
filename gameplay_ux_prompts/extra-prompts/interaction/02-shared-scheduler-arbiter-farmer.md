# Fair queue across enterprises - gameplay UX prompt

> Adapted from `prompts/extra-prompts/interaction/02-shared-scheduler-arbiter-farmer.md`. Focus: the player runs several enterprises at once and must trust the shared work queue to serve all of them.

## Player fantasy

You run three enterprises and one crew, and every morning a pile of work wants doing. You want to set priorities like a manager - harvest before the rain, feed the herd before fieldwork - and then trust that the queue is fair: the small enterprise you care about is not quietly starved by the big one. You want to see the queue, not guess at it.

## Goals

- **One queue, many owners:** every work order carries the enterprise that asked for it, so the player can tell who is waiting.
- **Priority with fairness:** urgent work goes first, but low-priority enterprise orders still make progress instead of waiting forever.
- **Visible preemption:** when a higher-priority order takes the crew, the displaced order is shown, not silently dropped.
- **Plan to queue:** the whole-farm plan's intentions become real queued orders the player can inspect.
- **Honest starvation signal:** if an enterprise has had nothing dispatched for a long time, the player is told, with the reason.
- **Reconciled completions:** each finished order posts to the ledger and is credited back to its enterprise.

## Where it appears

- **Guided Farm:** the **Work queue** board (grouped by enterprise, sortable by priority), the dispatch ticker, the enterprise cards' waiting badges, the plan panel, and the journal line for each dispatch or preemption.
- **Manual:** the scheduler tool group - submit, reorder, pause, resume - plus a queue table with enterprise, priority, age and state columns.
- **AI cockpit:** the job view lists each order it submitted with its enterprise, priority and dispatch outcome, including any preemption it caused or suffered.

## Core loop

1. **Notice** the Work queue: per-enterprise groups with counts, and the oldest waiting order flagged.
2. **Choose** a plan or a single order, set a priority, and see where it lands in the queue preview.
3. **Confirm** in the submit dialog, which shows how many orders are ahead, which enterprise owns each, and whether anything in progress will be preempted.
4. **See** the dispatch ticker: order, enterprise, phase, crew assigned, and any preempted order returned to the queue with its age kept.
5. **Plan** the next submission, often after reading the fairness line: "Livestock has waited 6 days; its next order is 3rd in line."

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the queue | Work queue | Enterprise filter | Orders grouped by enterprise with priority and age |
| Submit from plan | Plan panel > Send to queue | Plan id, priority | Queued orders with enterprise identity |
| Raise priority | Order row > Priority | 1-5 | Position changes; preview shows displaced work |
| Pause or resume | Order row | Reason | Order leaves or re-enters dispatch |
| Inspect a preemption | Dispatch ticker entry | - | Who displaced whom, and when |
| Open fairness readout | Work queue header | - | Per-enterprise wait time and last dispatch |
| Filter the queue | Work queue | Enterprise (picker), state, minimum age in days | Grouped orders with counts |

## Screens and panels

- **Work queue board:** three lanes - In progress, Queued, Waiting long - each card showing enterprise icon, order name, priority, age in days and assigned crew or machine.
- **Priority preview:** a mini-list of the top five orders after a change, with a "what moves" arrow and a warning when a change would starve another enterprise.
- **Dispatch ticker:** the last ten dispatches with enterprise tags; a preemption entry expands to show the displaced order and its preserved age.
- **Fairness readout:** one row per enterprise - orders submitted, dispatched, still waiting, longest wait - with a plain verdict ("Bees have not run in 9 days").
- **Plan panel:** the plan's intentions with a "queued / not yet queued" split.
- **Empty state:** "No work queued. Send a plan or submit a single order."

## Feedback and consequences

- **Before commitment:** the priority preview shows which enterprise's order will be overtaken and whether any in-progress order would be preempted.
- **After commitment:** a journal line per dispatch: "Combine harvest dispatched for Crops; Livestock feed order preempted, 2 days of progress kept."
- **Fairness warnings:** when an enterprise waits beyond a threshold, an amber card names it and offers a one-tap "bump it" or "why?" explanation.
- **Costs:** preemption shows any wasted work and the crew-time cost; the ledger line is linked from the ticker.
- **Never hide:** a paused order's pause reason, a cancelled order's sunk cost, or an order that is queued but has no qualified operator.
- **Estimates vs settled:** projected completion is labelled "estimate"; dispatch and settlement come from the engine.
- **Deal before commitment:** the priority preview names the displaced order and enterprise, the crew time it loses, and the starving enterprise's wait before the change is confirmed.
- **Receipt:** each dispatch and preemption keeps a receipt in the ticker: order, enterprise, crew, the displaced order and its kept age, until the next dispatch replaces it in the last-ten list.

## Progression and unlocks

- **New player:** one enterprise and a simple ordered queue; the player learns that orders run in priority order.
- **Early:** a second enterprise; the fairness readout appears with two rows.
- **Mid:** preemption is taught with a deliberate storm-week scenario where harvest must jump ahead of routine work.
- **Later:** the student manages three or more enterprises and can compare a strict-priority day with a fair-share day and see the difference in wait times.
- The queue table grows columns (enterprise, age, crew) as the student understands each one.

## Failure and recovery

- "No qualified operator for this order yet. It will wait; nothing is charged." -> Hire or certify, or reassign.
- "This order was preempted by a higher-priority harvest." -> Resume now, or leave it to auto-resume; age is preserved.
- "An enterprise has waited too long." -> the fairness card explains whether it is priority, capacity or a gate.
- "This order was cancelled after 21 days paused." -> the sunk cost is shown and a re-submit action is offered.
- Every refusal keeps the order visible with its state and the next valid action.

## Workers and automation

- The crew panel shows each worker's current order, enterprise tag and shift remaining; idle hands are listed with a "qualify for" hint.
- Delegated orders show the delegated hand as preferred, with a note when the scheduler reassigns because that hand is unavailable.
- Night automations propose orders (for example irrigation timers) into the same queue, tagged as proposed, so they compete fairly.

## Accessibility and comfort

- Priority is a number plus a word (Urgent, High, Normal, Low), never color alone; enterprise tags carry an icon and a name.
- The queue table is fully keyboard navigable with row actions in a context menu; drag-to-reorder is optional, with keyboard move up/down equivalents.
- Ages read as "6 days", not a raw tick count; wait bars include the number in text.
- Reduced motion: no reorder animation; the list simply settles and the changed row is outlined.
- Plain copy: "starvation" is shown as "hasn't run in a while".
- 360 px: the three lanes stack into one column with sticky lane headings, no horizontal scroll; priority and pause actions are 44 px targets.
- Names match visible content: an order's accessible name includes its enterprise and priority word, and a preemption entry reads both orders' names rather than an arrow alone.

## Player mental model and learnability

- **Prerequisites:** the student knows what a work order is and that one crew can do one job at a time.
- **Likely misconception:** a high-priority enterprise will always win, so the other one can never run. The fairness readout must show low-priority orders still progressing.
- **First success:** raising a small enterprise's order and seeing it dispatched without breaking the harvest.
- **Teaching order:** queue -> priority -> preemption -> fairness -> plan-to-queue.
- **Safe practice:** Practice mode with two small enterprises and a seed where no weather pressure exists, so the student can experiment with priorities without a loss.

## Usability risks

- **A low-priority enterprise is silently starved** - prevention: the fairness readout and waiting-long lane surface it; recovery: a bump action and an explanation of what was blocking it.
- **Preemption looks like a lost order** - prevention: the displaced order appears in the ticker with its preserved age; recovery: a resume action and a journal link.
- **The plan is assumed to be the queue** - prevention: the plan panel separates intentions from queued orders; recovery: a Send to queue action with a preview.
- **Trust risk: dispatch counts look larger than settled work** - prevention: every dispatch links to its settlement receipt; recovery: a reconcile view showing dispatched vs settled.
- **A paused order is a dead row with no reason** - prevention: the pause reason on the row and in its menu; recovery: a Resume action with the reason kept in the journal.
- **A wait bar without a number is read as zero** - prevention: every bar carries its day count in text; recovery: the fairness readout gives the exact value.

## Emotional experience and pacing

- **Before:** managerial eagerness, with a worry that one enterprise will eat everything.
- **During:** the pleasure of tuning priorities and watching the queue respond.
- **After:** confidence in the crew and the plan; the suspicion that the game is unfair is gone.
- **Peak and ending:** the peak is a preemption that saves a harvest while the small enterprise still gets served that week; the ending is a fairness readout with no red row. Remove the feeling of being second-guessed by a hidden queue.

## Juice and feedback moments

- **Order dispatched** (level 2): the card slides from Queued to In progress with the crew name attached and the enterprise tag staying visible; reduced motion: instant move with a 120 ms outline; sound: short dispatch click, opt-in.
- **Preemption explained** (level 2): the ticker entry expands with an arrow from the urgent order to the displaced one and the words "progress kept"; reduced motion: static arrow and text; sound: none.
- **Fair week** (level 3): at week's end, the fairness readout stamps "Every enterprise ran" with each enterprise's orders settled; reduced motion: static stamp; sound: quiet chime, opt-in.

## Open questions

- Is strict priority ever correct, or should the default be fair-share with urgency as a boost?
- How long should an enterprise wait before the game calls it out - one week, two, or by enterprise size?
- Should the player be allowed to pin one order as "never preempt" and what does that do to fairness?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every queued order shows its originating enterprise, priority and age before dispatch.
- [ ] A low-priority enterprise order eventually dispatches under a fixed seed, or the UI explains exactly why it cannot.
- [ ] A preemption returns the displaced order to the queue with its age and any progress preserved and visible.
- [ ] The fairness readout per enterprise reconciles submitted, dispatched and still-waiting orders.
- [ ] The priority preview names every order that moves and every order that would be preempted before the change is applied.
- [ ] A paused order shows its reason and a resume action on the same row.
- [ ] Each dispatch and preemption entry links to its settlement receipt.
- [ ] The queue at 360 px has no horizontal overflow and keeps lane headings visible.
- [ ] A test would fail if a low-priority enterprise starved under a fixed seed.

## Core dependencies (out of scope)

- The scheduler's comparator, preemption rules and aging policy are engine-owned; the UI displays their decisions and never re-ranks locally.
- Per-enterprise attribution of work orders must be carried in engine state for the queue and fairness readout.
- Real dispatch and settlement counts are engine values; the UI shows them verbatim and marks projections as estimates.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
