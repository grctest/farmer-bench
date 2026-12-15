# Large-crew farmer with multiple foremen - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/05-large-crew-multi-foreman-farmer.md`. Focus: the Guided Farm experience of running a deep, foreman-led crew over a full season.

## Player fantasy

You run an operation too big to do yourself, so you build something bigger than you: a crew of hands, two or more foremen, and a chain of trust from your desk to the field. Your day is the org chart, the delegation queue, the review inbox and the payroll calendar - and the fantasy is that a well-built team clears work you never touched, while you keep the money, the people and the paperwork honest.

## Goals

- **Hire a deep crew**: buy hands and foremen at published wages, understand the 10-hand cap, surge pricing and the onboarding ramp before the first wage posts.
- **Build the org**: assign reports under the owner and under foremen, stay inside span of control, and see the same hierarchy in the chart and the delegation status.
- **Configure each worker**: specialty, certification, spend limit, autonomy policy, standing duties and PPE - each with a visible effect on what the person can do.
- **Delegate**: hand a work order to a qualified, rested worker under the right supervisor, and know before confirming whether it needs approval.
- **Review the work**: verify, answer blockers, clarify, refuse, reinstruct - and understand that a failed review withholds pay.
- **Keep payroll and compliance current**: pay before the deadline, fund workers' comp, file labour papers, and keep the penalties at zero.
- **Keep people**: watch morale, fatigue and resignation risk, and coach or warn before a good hand walks.
- **Read the season**: did extra hands create real capacity, did delegated work settle, and did wages and compliance reconcile to cash and NAV?

## Where it appears

- **Guided Farm:** the People desk with Org chart, Crew roster, Delegation queue, Review inbox, Payroll and compliance, and Performance tabs; team badges on the farm map; the daily "what needs you" card; journal and inbox results.
- **Manual:** the labour tool group (hire, fire, promote, assign report, delegate, verify, payroll) with schema-driven forms and entity pickers instead of free-text worker ids - brief here.
- **AI cockpit:** a delegation view of the calls made, the supervisor each task passed through, and any rejected call with its code - brief here.

## Core loop

1. **Notice** the People desk badge: unreviewed tasks, a payroll due date, an exhausted hand, a span warning, a resignation risk.
2. **Choose** the action that unblocks the most work: hire, promote, delegate, approve, review, coach, pay.
3. **Confirm** after a preview that names the wage cost, the approval requirement, the qualification and the span effect.
4. **See** the result: the task moves to queued or reassigned, the journal records it, cash and withholding post, the roster updates.
5. **Plan** the next step - usually tomorrow's review pass or the next payroll - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Hire a hand or foreman | People desk > Hire | Candidate, role, wage, certifications | Debits the wage and onboarding cost; the worker appears on the roster |
| Promote a hand | Crew roster > Worker > Promote | Worker, role | Creates a foreman; frees a report slot under the owner |
| Assign a report | Org chart > Drag or Assign | Worker, manager | Rebuilds the hierarchy within span limits |
| Set specialty / certify | Worker record | Specialty, certificate, exam | Pays the fee; gates the work the worker may take |
| Set spend limit | Worker record > Authority | Limit in dollars | Allows delegation up to that amount; above it needs approval |
| Set standing duty | Roster board | Duty, interval, assignee | The crew performs it on schedule, including at night |
| Delegate a work order | Delegation queue | Task, worker, supervisor | Queues or proposes the task; may require approval |
| Verify a task | Review inbox | Task, verdict, note | Grades the work; a failed review withholds pay |
| Answer a blocker | Review inbox > Message | Clarification or refusal | Keeps the task and the message thread visible |
| Pay payroll | Payroll card | Amount, comp | Clears the due date; posts wages, withholding and premium |
| File labour papers | Compliance calendar | Filing | Avoids the late penalty and the follow-up charge |
| Set spend limit (detail) | Worker record > Authority | Dollar field bounded 0 to cash on hand, step $50, defaulting to the current limit; worker and manager are pickers labelled by name, role and reports count, never ids | Saves the limit; a limit above cash is explained inline, and the approval requirement updates on the same screen |

## Screens and panels

- **Org chart:** the owner at the center, foremen one ring out, hands under them, and a span counter on every node ("4 of 4 reports"). A cycle or an unknown manager is refused with a plain sentence, never a silent drop.
- **Crew roster:** one row per worker with role, wage, skill, certifications, spend limit, fatigue, morale band and today's task. Sort by "needs attention" first.
- **Delegation queue:** proposed, queued and running tasks, each with the assigned worker, the supervisor, the reason it is waiting, and the approval chip.
- **Review inbox:** the tasks waiting on you, newest risk first, each opening a short thread: what was done, the worker's note, your verdict, and the pay consequence.
- **Payroll card:** accrued wages, review withholding, comp premium, the due date, and a single "Pay" action with a receipt preview.
- **Compliance calendar:** each filing with its due date, status and penalty if late.
- **Performance card:** quality, reliability and review discipline as three separate scores with a sample size, never one blended number.
- **Empty state:** "No crew yet. Hire your first hand, then a foreman when the work outgrows you."

## Feedback and consequences

- **Before commitment:** wage and onboarding cost, the span slot being used, whether the task needs approval, the worker's qualification and rest, and the payroll due date.
- **After commitment:** a journal line in plain language, an inbox result linked to the worker or task, cash and withholding deltas, and the updated queue.
- **Warnings:** span full, payroll due, worker exhausted, certification missing, standing duty overdue, resignation risk rising.
- **Never hide:** withheld pay, a rejection reason, the approval requirement, or the difference between a proposed and a queued task.
- **The deal is visible before commitment:** the delegate, hire and promote dialogs restate the task, the worker's qualification and rest, the supervisor, whether approval is required and why, the span slot used, and the wage or approval effect before Confirm.
- **In-dialog receipt:** a verified task or a paid payroll ends with a receipt in the dialog - verdict, withheld or released pay, each payroll line, the lesson, and "Review another" - instead of a toast and a closing dialog.

## Progression and unlocks

- **New player:** the owner alone, then one hire; the first delegation teaches the queue.
- **Early:** promote the first foreman once the owner's span fills; the org chart unlocks.
- **Mid game:** second team, specialties, spend limits, autonomy policies and standing duties.
- **Later:** contract crews, multi-team coordination, and a full-season conduct summary.

## Failure and recovery

- "This worker is exhausted. Rest them before assigning more." -> Rest from the worker row; the task stays queued.
- "This task needs approval: it exceeds the hand's spend limit." -> Approve from the review inbox or raise the limit.
- "Your foreman can't take that task: spray and harvest stay with the owner." -> Reassign to yourself or another qualified worker.
- "That assignment would create a loop in the org chart." -> Pick a different manager; the chart highlights the cycle.
- "Payroll is due in 2 days." -> Pay from the card; a late payment posts a penalty.
- "Critical work went unreviewed at day's end. Review pay was withheld." -> Open the inbox; the task is still there.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- This is the workers theme end to end: the crew, the duties, the owner's own hours and contractor capacity are the player's decisions.
- Standing duties and delegation progress run at night; the player sees the morning result, not the simulation.
- The scheduler owns task progress, fuel and wear; the player owns who does what and whether it was good.

## Accessibility and comfort

- The org chart is fully keyboard-navigable as a tree (arrows, Home/End), with focus announced as "foreman, 3 of 4 reports".
- Never color-only: span, approval, fatigue and morale carry an icon and a word.
- Money in tabular figures with units; hours and dollars are never mixed in one field.
- Message threads are plain text with a visible sender and day.
- Reduced motion removes node animations and count-ups; the numbers are final.
- 360 px width is the reference phone: the org chart falls back to an indented tree list with the same span counters, the roster becomes one card per worker, and nothing forces horizontal page scroll.
- Every row action is at least 44 px, axe reports no serious or critical violations with the review thread open, and each control's accessible name matches its visible label ("Verify task", not "verify").

## Player mental model and learnability

- **Prerequisites:** the student knows work takes time and people, that people get tired, and that a manager can only watch so many reports.
- **Likely misconception:** that more hires always means more output. The org chart must show span, qualification and rest as the real limits, and the queue must show work waiting on a person rather than on the field.
- **First success:** hiring the first foreman and watching two hands' tasks flow through them without the owner touching them.
- **Teaching order:** hire -> assign a report -> delegate one task -> review it -> pay payroll -> file the first paper.
- **Safe practice:** practice mode with a small crew; reassignment is reversible; hiring is always previewed.

## Usability risks

- **A foreman looks idle while hands sit queued** - prevention: the queue names the blocker (qualification, approval, rest, span); recovery: reassign, approve, or promote another foreman.
- **Payroll is a surprise** - prevention: the accrual and due date are visible every day, with the withholding line; recovery: the receipt reconciles to the card.
- **A rejected task reads as lost work** - prevention: rejection keeps the task and names the next action; recovery: reinstruct from the thread.
- **The span limit reads as a bug** - prevention: the chart shows "4 of 4" on the node; recovery: promote a foreman or move a report.
- **A withholding is read as a fee** - prevention: the payroll receipt labels it "review withholding" with the failed task link; recovery: open the task and re-review.
- **A blank certification cell reads as "certified for anything"** - prevention: "No certificate - tasks needing one are hidden", not an empty cell; recovery: the worker record lists the tasks they may take.
- **The org chart is unusable at 360 px** - prevention: the tree-list fallback below 480 px keeps every span counter and manager action; recovery: the chart is an enhancement over the list, never the only view.

## Emotional experience and pacing

- **Before:** responsibility - you are about to be someone's boss.
- **During:** attention to fit, fairness and fatigue while assigning and reviewing.
- **After:** pride when a team clears a queue you barely touched; concern when a hand is hurt or a review fails.
- **Peak and ending:** the peak is the first fully delegated day; the ending is the season conduct summary. Remove the feeling of micromanagement - the game should make delegation feel like the point, not a tax.

## Juice and feedback moments

- **Delegation accepted** (level 1): the task chip travels from your queue to the worker row and settles as "queued"; reduced motion: static chip; sound: none.
- **Foreman promoted** (level 3): the org chart reflows once and the new span counter appears; reduced motion: instant reflow; sound: one warm chord, opt-in.
- **Payroll settles** (level 2): the cash row and the liability row settle together and the receipt lists each line; reduced motion: final numbers; sound: a soft ledger click, opt-in.
- **Critical review closed** (level 2): the inbox row clears and the held pay releases with a visible delta; reduced motion: static release; sound: one clean tick, opt-in.

## Open questions

- How many workers before the roster needs a portfolio view instead of a table?
- Should the review inbox be first-in-first-out or ranked by risk and money?
- How much personality per worker is useful before it distracts from the management read?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The org chart shows each node's span and refuses a cycle or an unknown manager in plain language.
- [ ] Delegation states, before confirming, whether approval is required and why.
- [ ] An exhausted worker has a visible rest path and the queued task survives it.
- [ ] Payroll shows the due date, withholding and premium before payment, and the receipt reconciles.
- [ ] A failed review withholds pay and links back to the task.
- [ ] Each labour filing shows its due date, status and penalty exposure.
- [ ] The season summary reconciles wages, penalties and completed work to cash and NAV.
- [ ] No raw tool name, JSON or id appears on the People desk; workers, managers and tasks are pickers labelled by name, role and task.
- [ ] Every wage, spend limit, hours and span number is bounded, unit-labelled and defaulted where safe; withheld pay is never folded into a fee.
- [ ] The delegate and payroll dialogs show the deal - approval requirement, span slot, wage, withholding - before Confirm, and each ends in an in-dialog receipt.
- [ ] With the review thread open: axe is clean for serious/critical violations, the org chart and thread are keyboard-complete, and 360 px has no horizontal overflow.
- [ ] A test names the cycle refusal and the approval rule: a loop in the org chart is refused in plain language, and an over-limit task cannot be queued without approval.

## Core dependencies (out of scope)

- Span-of-control limits, the foreman task allowlist, approval rules and delegation quality are engine rules; the UI displays them and never recomputes them.
- Payroll settlement, workers' comp, penalties and filing deadlines are engine/Night truth.
- Morale, resignation risk, injury and scheduling capacity are engine models; the UI shows their bands and results.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
