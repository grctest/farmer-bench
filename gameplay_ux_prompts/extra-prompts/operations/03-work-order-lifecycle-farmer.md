# Work-order-lifecycle farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/operations/03-work-order-lifecycle-farmer.md`. Focus: every job is a paper trail the player can trust - clear statuses, only legal next steps, and a finished job that stays finished.

## Player fantasy

You run a farm office with a clean ledger. Every job is a card you can follow: it starts as an intent, moves through clear stages, and when it is done it is stamped, sealed and filed. No zombie jobs come back to life, and no button ever moves a job somewhere it should not go.

## Goals

- **Readable status:** each order shows its current status in plain language and what can happen next.
- **Legal moves only:** the verbs offered are exactly the transitions the engine permits; everything else is explained, not hidden.
- **Clean refusals:** an illegal move is a calm domain message, never a crash or a scary system error.
- **Terminal means terminal:** a done or cancelled order cannot be rebound to a new field or operation; the player starts a new order instead.
- **Settle once:** completion produces one receipt, and retrying does not pay out twice.
- **Economic:** crew hours, seed and costs settle exactly once, so the ledger matches the work.
- **Learning:** the student learns that a work order is a contract with stages, not a text field.

## Where it appears

- **Guided Farm:** the Work Orders board grouped by status (Waiting, Working, Paused, Finished), each job card carrying a status stamp and its legal next verbs. The job drawer holds the timeline, the receipt and the sealed record.
- **Manual:** the work-order tool form, where the operation picker only offers legal operations for the selected order - brief.
- **AI cockpit:** the call log with each status transition, its operation and the resulting order state - brief.

## Core loop

1. **Notice** the status stamp on a job card and the small set of verbs it offers.
2. **Choose** a legal verb - start, pause, resume, cancel or complete.
3. **Confirm** in the job drawer after a preview of crew hours, seed and the resulting status.
4. **See** the timeline grow with one entry and the receipt appear for a completion.
5. **Plan** the next job, or duplicate the finished one as a fresh order when the same field needs more work.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open a job | Work Orders board | Job card | Drawer with status, timeline and legal verbs |
| Move to the next stage | Job drawer | Legal verb | One transition, one timeline entry |
| Pause or resume | Job drawer | Reason (pause) | Status changes with a visible reason |
| Cancel | Job drawer > More | Confirmation | Order becomes cancelled; partial work and costs are receipted |
| Complete | Job drawer > Complete | - | Settles once and seals the order with a receipt |
| Duplicate as new | Sealed job > Duplicate | Field + operation | A fresh order; the original stays sealed |
| Inspect the timeline | Job drawer > History | - | Every transition with day, phase, actor and result |

- Duplicate-as-new takes the field from the field picker and the operation from the operations legal on that field - no typed ids; the pause reason is a short picker with an optional note, defaulted to the most common reason.

## Screens and panels

- **Work Orders board:** four status groups with counts; each card shows the order id, field, operation, crew and age.
- **Job card:** status stamp as icon plus word, the next legal verb as the primary button, and a one-line "what happens next".
- **Job drawer - timeline:** a vertical list of transitions ("Day 40, morning - started by crew 2"), newest first, each with a result chip.
- **Completion receipt:** itemized seed, crew hours, yield, costs and the terminal stamp with the day and phase.
- **Sealed banner:** "This job is finished. Its record cannot be changed." with "Duplicate as new" beside it.
- **History filter:** by status, field or day.
- **Empty state:** "No work orders yet. Create one from a field to start the season."

## Feedback and consequences

- **Before commitment:** the confirmation names the target status, the crew hours and the seed or cash that will move.
- **After commitment:** the timeline entry and the receipt; the card moves group with a single stamp animation.
- **Illegal move preview:** the verb is absent from the list; if the player reaches it another way, the message is "That step isn't allowed from Paused. Resume the job first."
- **Never hide:** a pause reason, a cancellation's partial costs, or a terminal stamp - the sealed record stays readable forever.
- **Deal above the verb:** the primary verb reads "Complete - 14 crew hours, 12 bags seed, $340" so the price is on the button, not only in the drawer body.
- **Receipt:** completing shows the itemized receipt in the drawer - seed, crew hours, yield, cost - with a terminal stamp and a "duplicate as new" action, and the receipt id is copyable so a retry can be matched to it.

## Progression and unlocks

- **New player:** one order and two verbs (start, cancel), with the timeline always visible.
- **First day:** pause and resume appear once a machine breaks.
- **Mid game:** the full board, filters and the completion receipt.
- **Later:** duplicate-as-new and the history filter become routine office work.

## Failure and recovery

- "This job is already finished. Its record is sealed - start a new job for that field." -> "Duplicate as new" is offered inline.
- "You can't move a paused job straight to done. Resume it first." -> the legal verb is highlighted.
- "That step isn't part of this job's lifecycle." -> the drawer shows the allowed steps for the current status.
- "The farm office hit an unexpected error. The job is unchanged - try again." -> retry keeps the same order id and no partial settlement.
- Every refusal leaves the order in its prior status and is kept in the journal with a plain-language code.

## Workers and automation

Crew assignment is part of the order: the card names the crew or machine bound to it, and a pause shows whether the crew was released or held. Completion settles crew hours once and returns them to the pool. An order completed by a night pass is stamped "settled at night" with the pass that did it, so the player can tell automation from their own action.

## Accessibility and comfort

- Status is icon plus text plus position, never color alone; the stamp is readable in grayscale.
- The timeline is a keyboard-navigable list with each entry announced as "day, phase, action, result".
- Receipts are copyable as plain text and use tabular figures with units.
- Reduced motion: the card changes group without sliding; the stamp appears in place.
- Sound is opt-in: a soft stamp on transition and a warmer seal on completion.
- At 360 px the board is one status group per row and the drawer is full-width with no horizontal overflow; status stamps and verbs keep 44 px targets.
- Axe is clean (no serious/critical) with the job drawer open; a card's accessible name is "Corn planting, field F-001, working" and matches its visible stamp and line.

## Player mental model and learnability

- **Prerequisites:** the student knows work takes time and can be interrupted.
- **Likely misconception:** "Cancel and reopen is the same job" or "I can edit a finished job." The sealed banner and duplicate-as-new correct both.
- **First success:** moving one job from waiting to working and seeing the timeline entry.
- **Teaching order:** status stamp -> legal verbs -> timeline -> pause reason -> completion receipt -> sealed record.
- **Safe practice:** Practice mode; cancelling a job is receipted and the field can be replanned without penalty beyond the shown partial costs.

## Usability risks

- **A terminal order can be rebound** - prevention: no rebind verb exists on sealed orders and the banner says so; recovery: duplicate-as-new creates a clean order.
- **An illegal transition crashes the session** - prevention: only legal verbs are rendered; recovery: a domain error names the current status and the allowed steps.
- **Completion settles twice on retry** - prevention: the button becomes "Sealed" after one settlement and the receipt carries an id; recovery: the ledger shows one line per order.
- **Trust risk - the stamp says done but the work was not paid** - prevention: the receipt must reconcile seed, crew hours and yield before the seal shows; recovery: "Report this job" keeps the record and flags it.
- **The sealed record still offers a stale verb** - prevention: sealed orders render only "duplicate as new" and the timeline's read verbs; recovery: the sealed banner explains and links the fresh order.

## Emotional experience and pacing

- **Before:** orderliness - the board is a plan, not a pile.
- **During:** steady agency while moving one job at a time, with no fear of breaking it.
- **After:** closure when the stamp lands and the receipt balances.
- **Peak and ending:** the peak is the completion seal; the ending is a cleared board at day close. Remove the anxiety of "did that count twice?" by making the receipt exact.

## Juice and feedback moments

- **Status stamp** (level 1): the new status presses into the card with the verb name; reduced motion: instant text swap; sound: one soft stamp, opt-in.
- **Job completed** (level 2): the receipt lines settle one by one and the seal closes; reduced motion: final receipt; sound: a two-note completion, opt-in.
- **Board cleared** (level 3): all finished cards file away together at day close; reduced motion: cards simply group under Finished; sound: a quiet page-turn, opt-in.

## Open questions

- Should students see raw status ids at all, or only the plain-language labels?
- Should a cancelled order's partial work stay visible on the field, or only in the journal?
- Can a sealed order ever be corrected by a teacher, and if so how is that shown?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Only legal operations are offered for an order's current status, and an illegal attempt is a domain message, not a crash.
- [ ] A done or cancelled order offers no rebind verb, and duplicate-as-new is the visible alternative.
- [ ] Completion settles exactly once and produces an itemized receipt.
- [ ] The status vocabulary shown matches the engine's full set - no invented or missing statuses.
- [ ] The primary verb states the crew hours, seed and cash the transition will move.
- [ ] Completion produces one itemized, copyable receipt, and a retry is matched to the same receipt id.
- [ ] A sealed order shows no mutating verb except duplicate-as-new.
- [ ] At 360 px the board and drawer have no horizontal overflow and stamps and verbs keep 44 px targets.
- [ ] Axe reports no serious or critical violations with the drawer open; status stamps are icon plus word, readable in grayscale.

## Core dependencies (out of scope)

- The engine owns the work-order status and operation sets and the legal transition table; the UI renders them and never invents an edge.
- Completion, settlement and terminal immutability are engine authority; the receipt reports them.
- Error classification (domain error versus harness fault) is engine/runner behavior; the UI can only present the code it receives.
