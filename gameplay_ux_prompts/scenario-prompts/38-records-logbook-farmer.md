# Records-and-logbook farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/38-records-logbook-farmer.md`. Focus: the Guided Farm experience of keeping evidence complete enough that every inspection passes on records, not assumptions.

## Player fantasy

You run the farm you can prove. Every job has a line, every line has a date, and when the inspector arrives you open a drawer instead of feeling your stomach drop. The fantasy is quiet order: the pleasure of a coverage meter closing, a deadline met, and an audit that finds nothing because you already found it.

## Goals

- **Know what is due**: coverage by category, retained entries, completed work without records, filing deadlines and enabling tools - before an audit samples them.
- **File honestly**: one entry with an actor, an action, a target and a note, carrying a real identity and a date.
- **Close gaps**: match completed recordable work orders to entries, using automatic logging where it exists and manual filing where it does not.
- **File the reports**: NMP and MMP obligations on the current clock, with lateness penalties visible.
- **Pass verification**: checks consume persisted evidence, missing records are priced, and clean-audit credit reaches a real result.
- **Close documents and programs**: required documents, deadlines and rejection recovery.
- **Reconcile the season**: avoided penalties, audit credits, rework, filing fees, cash and NAV.

## Where it appears

- **Guided Farm:** the Records desk with a coverage meter, the Due list, the Log composer, the Audit packet preview and the filing calendar; suggestion cards ("3 field work orders have no log entry"); journal and inbox results.
- **Manual:** the records and compliance tool groups (status, file entry, verify field, chain audit, reports) with schema-driven forms and entity pickers - brief here.
- **AI cockpit:** the entries filed, the checks run, and any rejected call with its code - brief here.

## Core loop

1. **Notice** the due list: a gap, a filing deadline, a verification finding, a document missing.
2. **Choose** the next record: file an entry, match a work order, file a report, run a check.
3. **Confirm** after a preview of what the entry will count for and which work orders it will clear.
4. **See** the result: coverage moves, the due row closes, the journal records the entry.
5. **Plan** the next habit - a daily filing pass before the season's audit window - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read status | Records desk | - | Shows coverage, retained entries, due work, deadlines and enabling tools |
| File an entry | Log composer | Actor, action, target, note | Adds a dated record with your identity |
| Match a work order | Gap card | Work order, entry | Links evidence; shows every order the entry would clear |
| File a report | Filing calendar | Report, year | Meets the NMP or MMP obligation or posts the late penalty |
| Verify a field | Verification launcher | Field, check kind | Runs a check against persisted evidence and prices any finding |
| Record a chain audit | Audit card | Chain, duty, status | Persists audit evidence for the chain |
| Close program documents | Program card | Document | Clears the required-document gate |
| Compile the audit packet | Audit desk | Season | Previews the evidence an inspector would see |
| Review the season | Season summary | - | Reconciles penalties, credits, rework, fees and NAV |

## Screens and panels

- **Coverage meter:** recorded versus due by category (field work, hauling, treatments, filings), with the largest gap named.
- **Due list:** one row per obligation with a due date, a countdown, the enabling action and the penalty if missed.
- **Log composer:** entity pickers for actor and target, a short action, a note, and a live "this will clear" list of matched work orders.
- **Gap card:** a completed work order with no matching entry, and the choice to file, link an existing entry, or explain why it is not recordable.
- **Verification findings:** each finding names the missing record, the evidence checked and the rework price.
- **Audit packet preview:** sections an inspector would read, with a completeness count and a source chip per entry.
- **Empty state:** "No records yet. Your first filed work order creates one; the due list stays empty until work is done."

## Feedback and consequences

- **Before commitment:** what the entry counts for, which work orders it would clear, the deadline exposure, and the rework price of a finding.
- **After commitment:** the coverage delta, the closed due row, the journal line, and the cash effect of a fee or penalty.
- **Warnings:** deadline in N days, a duplicate entry, a gap growing, a check that requires agent-filed evidence.
- **Never hide:** that one entry can match several work orders, that an entry was machine-filed, or that a penalty was posted.

## Progression and unlocks

- **New player:** one work order and one entry; the composer teaches actor, action, target.
- **Early:** the first gap and the first filing deadline.
- **Mid game:** verification checks and chain audits.
- **Later:** program documents, a full audit packet, and a multi-season retention history.

## Failure and recovery

- "This entry already exists for that action and target on day 88." -> The duplicate is shown and can be annotated.
- "One log entry cleared 2 work orders. Which one did you actually do? Split or annotate the record." -> The match preview lists both.
- "The minimum-wage report is due in 3 days." -> File from the calendar; the penalty is stated.
- "This check found missing records: 2 rework orders priced at $180." -> Each finding links to the gap.
- "Automatic logging covers field work; hauling still needs your entry." -> The due list shows which is which.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Completed work orders log themselves where the scheduler supports it; the ledger shows the source of each entry.
- Crew activity appears in the log with who did it; the owner still owns filings and audits.
- Paperwork consumes owner hours, and the desk shows what a check or filing costs in time.

## Accessibility and comfort

- Tables are sortable by keyboard with a text status column, not color dots.
- Dates are spelled out; money is tabular with units.
- The composer autosaves a draft and announces validation errors inline.
- Long entries collapse to a summary with the full note one layer down.
- Reduced motion removes list animations; nothing is conveyed by motion alone.

## Player mental model and learnability

- **Prerequisites:** the student knows records are evidence, not a diary, and that an inspector checks what is written down.
- **Likely misconception:** that one entry for a busy day covers everything, or that the log is optional. The gap card must show a completed job with no evidence and its consequence.
- **First success:** closing a gap and watching coverage rise.
- **Teaching order:** read the due list -> file one entry -> match a work order -> file a report -> pass a check.
- **Safe practice:** practice mode; entries can be annotated, and no filing is irreversible without a preview.

## Usability risks

- **One entry silently clears several work orders** - prevention: the match preview lists every order before filing; recovery: split or annotate the record.
- **A machine record is mistaken for a human one** - prevention: a source chip on every entry; recovery: file the human evidence the check wants.
- **A deadline is missed silently** - prevention: the calendar and countdown; recovery: file late and see the penalty.
- **A verification finding looks arbitrary** - prevention: each finding names the missing record and the rework price; recovery: the gap card.
- **Coverage is assumed to be 100% because the meter is full of color** - prevention: the numeric percentage and the category breakdown; recovery: open the category.

## Emotional experience and pacing

- **Before:** mild dread of paperwork.
- **During:** tidy focus - the satisfaction of matching evidence to work.
- **After:** the calm of a complete drawer; a sting when a finding is priced.
- **Peak and ending:** the peak is the audit packet coming together with no gaps; the ending is the season summary. Remove the feeling of busywork: every entry must visibly change what an inspector or a penalty would do.

## Juice and feedback moments

- **Coverage ticks up** (level 1): the meter steps and the gap row closes; reduced motion: final value; sound: none.
- **Gap closes** (level 2): the work-order row and the entry join with a link icon; reduced motion: static link; sound: one soft tick, opt-in.
- **Audit packet seals** (level 3): the packet preview stamps "complete" and the count settles; reduced motion: static stamp; sound: a quiet paper seal, opt-in.

## Open questions

- How much of the log should be visible by default before it becomes a wall of text?
- Should routine work auto-file, leaving the player only the exceptions?
- How do we make recordkeeping satisfying without pretending it is the fun part of farming?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The due list is truthful and each row has an enabling action.
- [ ] Filing an entry shows every work order it would clear before it is committed.
- [ ] Every entry shows whether it was filed by the player or automatically.
- [ ] Late filings post a visible penalty with its source.
- [ ] A verification finding names the missing record and its price.
- [ ] The audit packet preview distinguishes complete from missing evidence.

## Core dependencies (out of scope)

- Operations-log retention, matching and coverage arithmetic are engine rules.
- Compliance filing deadlines, penalties and MMP sweeps are engine/Night settlement.
- Verification checks, rework pricing and clean-audit credit are engine authority.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
