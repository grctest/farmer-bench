# Invariant-violation probe - gameplay UX prompt

> Adapted from `prompts/testing_prompts/13-invariant-violation-probe.md`. Focus: the Guided Farm experience of trying to break the game and being told, clearly, why you cannot.

## Player fantasy

You are the farmer who keeps poking the machine to see if it is honest. You try to stack an impossible work order, oversell a bin, overfill a pen, or move money that does not add up - and the game stops you with a plain reason instead of letting the world quietly rot. The fantasy is *trust through resistance*: the rules feel solid because you felt them push back.

## Goals

- **See the guard**: every impossible attempt is refused with a reason that names the subsystem in farm language, not a stack trace.
- **Try the classic breaks**: an org chart that loops or over-spans, a worker supervising beyond their rank, a work order with an unknown operation, overlapping coverage runs, an unbalanced ledger posting, an over-capacity herd, invalid machinery options, a system running without its domain.
- **Recover cleanly**: after a refusal the session is exactly as it was - no half-applied mutation, no lost form input.
- **Read the record**: the refusal is in the journal with a code a student can understand and a next step.
- **Trust the totals**: money and units are never off by one, never negative in a way that mints cash, never overflowed silently.

## Where it appears

- **Guided Farm:** the Integrity desk (state health summary, refusal log), the action dialog's refusal state, the journal, and the day recap when a tick guard fires.
- **Manual:** the same tools with raw inputs - brief.
- **AI cockpit:** rejected calls with their codes - brief.

## Core loop

1. **Notice** the integrity summary: all guards green, or one subsystem flagged.
2. **Choose** a deliberate impossible action (or a legitimate one that hits a limit).
3. **Attempt** it through the normal guided form.
4. **Read** the refusal: what rule, which entity, what would make it valid.
5. **Recover**: the form keeps the input, the state is untouched, and the next valid action is offered.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect state health | Integrity desk | - | Per-subsystem guard status and last failure |
| Attempt an invalid assignment | People desk | Worker, manager, span | Refused with the hierarchy reason |
| Attempt an overlapping work order | Work orders | Field, machine, operator | Refused with the coverage reason |
| Attempt an unbalanced transfer | Finance desk | From, to, amount | Refused; the ledger is unchanged |
| Attempt an over-capacity housing move | Animals desk | Herd, housing | Refused with capacity numbers |
| Recover and retry | Any refusal card | - | Input preserved; valid next action offered |
| Pick a manager | People desk | Manager picker grouped by availability, with each manager's span | A manager who would close a loop is listed and disabled with the reason |
| Set the transfer amount | Finance desk | Cents field bounded to the source balance, defaulted to it | Debit and credit preview update before confirm |
| Set housing head | Animals desk | Head stepper bounded to the pen's free capacity, unit "head" | Current, free and maximum shown beside the stepper |

## Screens and panels

- **Integrity summary:** one row per subsystem (foundation, scheduler, ledger, livestock, environment, domains), each green/flagged with the last checked tick.
- **Refusal card:** the rule in one sentence, the affected entity, the numbers involved, and the enabling action.
- **Ledger check:** debits equal credits, with the two sides visible when they do not.
- **Coverage check:** overlapping runs drawn on a small band so the overlap is visible, not just named.
- **Journal entry:** timestamp, attempted action, code, plain text, next step.
- **Empty state:** "No guard has fired this session. That is good news, and the checks are still running."

## Feedback and consequences

- **Before commitment:** the form shows the current limit (span, capacity, coverage) so the attempt is informed.
- **After commitment:** a refusal with the reason and no state change - the delta is visibly zero.
- **Warnings:** a limit approaching (span at max, bin nearly full, coverage nearly capped) before the refusal.
- **Never hide:** a guard that fired, a fallback that was used, or a number that could not be validated.
- **Deal before commitment:** the refusal preview shows the exact values the guard will compare - span after the hire, overlap in hours, debit versus credit, head after the move - set against the limit, so the outcome is visible before the attempt is sent.
- **In-dialog receipt:** every attempt ends in a receipt inside the dialog: held or not, the rule, the unchanged totals, and a Retry or Fix action. It stays until dismissed; no toast closes the dialog.

## Progression and unlocks

- **New player:** only legitimate limits are shown; the integrity desk is a quiet status strip.
- **Mid game:** the refusal log and the recovery path.
- **Later:** deliberate adversarial attempts with the full guard catalogue as a teaching exercise in trust.

## Failure and recovery

- "That assignment would create a loop in the chain of command. Pick a manager who is not below this worker." -> Manager picker.
- "This work order overlaps another on the same field and machine. Move it to a free window." -> Window picker.
- "This transfer does not balance: $1,000 out, $900 in. Fix the amount or the account." -> The form keeps both fields.
- "The pen holds 120 head; this move would make 135." -> Housing picker.
- "The system tried to run without its domain active. Activate the domain or stop the system." -> Domain action.
- After every refusal, the session continues with no half-applied change.

## Workers and automation

The guards that fire here are the ones protecting the crew, the queue and the money; the integrity desk links each flagged subsystem to the desk where it can be fixed.

## Accessibility and comfort

- Keyboard path through the integrity list and each refusal card.
- Status is icon + text + color; a refusal never relies on red alone.
- The numbers involved are shown in a table with units.
- Reduced motion: no shake on refusal; the card simply appears.
- Plain language for every code.
- At 360 px the refusal card stacks the rule, the numbers table and the next action with no horizontal overflow; Retry and Fix are at least 44 px.
- Axe reports no serious or critical violations with the refusal card open; each refusal's accessible name is its plain sentence, not its code.

## Player mental model and learnability

- **Prerequisites:** the game has rules and a ledger; mistakes can be attempted but not silently accepted.
- **Likely misconception:** a refusal means the game is broken. The refusal card exists to invert that: it explains the rule and shows the world is intact.
- **First success:** triggering one refusal, understanding it, and recovering with the input still there.
- **Teaching order:** capacity limit -> scheduler overlap -> ledger balance -> hierarchy -> domain activation.
- **Safe practice:** practice mode; nothing attempted here has to be destructive.

## Usability risks

- **A refusal is read as a bug** - prevention: the card states the rule, the numbers and the next action; recovery: the integrity summary shows the state is unchanged.
- **A silent acceptance goes unnoticed** - prevention: the probe summary lists each attempt and its outcome (held or not); recovery: re-open the receipt from the journal.
- **Recovery loses the form input** - prevention: preserve every field on refusal; recovery: the retry starts from the same values.
- **A guard fires without a visible reason** - prevention: every code has a sentence; recovery: the journal keeps the code for support.
- **A disabled manager hides why** - prevention: the looping manager stays listed, disabled, with "would create a loop" beside it; recovery: the nearest valid manager is suggested.
- **A value the guard could not compute reads as zero** - prevention: it shows "not available" with the field that failed; recovery: the journal keeps the unvalidated value for support.

## Emotional experience and pacing

- **Before:** curiosity, a little mischief.
- **During:** tension as each attempt is made - will it hold?
- **After:** respect when it holds; a clear sense of agency when a real limit is explained.
- **Peak and ending:** the first honest refusal is the peak; the ending is a clean integrity summary. Remove frustration: never a dead end, always a next step.

## Juice and feedback moments

- **Guard holds** (level 2): the refused row settles with a calm lock chip, not a red shake; reduced motion: static chip; sound: one low quiet note, opt-in.
- **Ledger reconciles** (level 2): the two sides align and the delta reads zero; reduced motion: final numbers; sound: none.
- **Silent acceptance - a finding** (level 3): the row is held and highlighted with a text banner until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should the integrity desk be a first-class desk for students, or an expert view behind More tools?
- How much of the guard catalogue should a student ever see by name?
- Is a deliberate-breaking exercise a good tutorial chapter, or does it teach the wrong instinct?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every refusal names the rule, the entity and the next valid action.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] No refusal leaves a half-applied state change.
- [ ] The form keeps its input after a refusal.
- [ ] Every guard that fires is attributed to one subsystem.
- [ ] A fallback (if used) is visible rather than silent.
- [ ] Money and units are never off by one or silently overflowed.
- [ ] The refusal card shows the same numbers the guard compared, and the form keeps every field for a retry.
- [ ] No raw tool name, JSON or engine id appears on the integrity desk or refusal card; codes always sit beside a plain sentence.
- [ ] Every number is unit-labelled and bounded, and a value the guard could not compute reads "not available", never zero.
- [ ] Each attempt ends in an in-dialog receipt with a retry or fix action, and the state delta is visibly zero.
- [ ] At 360 px the refusal card has no horizontal overflow, and axe reports no serious or critical violations with it open.

## Core dependencies (out of scope)

- The invariant validators and their clamps are engine authority; the UI displays their verdicts.
- Transactional rollback is dispatcher behavior; the UI can only show its outcome.
- Any uncovered guard gap is a core finding, not a UI workaround.
