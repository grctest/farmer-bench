# Acreage-report and spot-check farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/91-acreage-report-spot-check-farmer.md`. Focus: the Guided Farm experience of filing clean acreage reports, surviving a tolerance spot-check on payment day, closing program documents, and keeping stacked program eligibility intact.

## Player fantasy

You are the farmer whose paperwork is exact. Every planted acre is on the report, every program document is closed, every eligibility stack is conflict-free - so when the spot-checker arrives on payment day, nothing is withheld. The fantasy is quiet competence: the payment lands because you did the boring thing right, and when something is off you can see exactly which acre or document caused it.

## Goals

- **See the whole program picture**: base acres, APH, planted history, filed acres, the election, report and payment deadlines, stacking state, and what is pending.
- **File acreage reports that match the ground**: crop, acres and year bound to planted history, with a confirmation that shows the difference from last year and from what is actually planted.
- **Survive the spot check**: understand the 5% tolerance in plain language before payment day, see which acres the check will compare, and know what happens if you are over or under.
- **Close every document**: see the required documents per program, close them with references, and get a clear refusal when one is missing.
- **Keep programs compatible**: see stacking conflicts before applying, and correct an election without losing what was already filed.
- **Understand the money**: FSA cash at payment separated from extended receivables, with the haircut applied to a real pending balance and a due date visible.
- **Learn from the season**: compare an accurate filing path against a sloppy one.

## Where it appears

- **Guided Farm:** a Programs desk with an **FSA card** (base acres, APH, filed vs planted, deadlines), an **Acreage report** wizard, a **Spot-check readiness** panel, a **Documents** checklist, a **Stacking** map of programs, a **Receivables** strip, suggestion cards, journal and inbox.
- **Manual:** the programs and finance tools - `get_fsa_payment`, `get_field_status`, `file_acreage_report`, `apply_grant`, `close_program_documents`, `get_upcoming_obligations` - as schema-driven forms with crop and program pickers. Brief here.
- **AI cockpit:** a programs job view listing filed reports, elections, closures and rejected calls with codes. Brief here.

## Core loop

1. **Notice** the FSA card: the next deadline, filed versus planted acres per crop, documents still open, and any stacking conflict badge.
2. **Choose** the next move: file or correct a report, apply or elect a program, close documents, or open a receivable.
3. **Confirm** after a preview: acres to file against planted evidence, the tolerance band, the programs affected, and any payment withheld.
4. **See** the result: a filed marker, a closed document check, a journal line, an inbox entry, and the payment or receivable state.
5. **Plan** the next deadline on the plan queue - the report deadline, the payment day, or a document due date.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the FSA card | Programs desk | - | Base acres, APH, planted history, filed acres, deadlines, stacking state |
| File an acreage report | Acreage wizard | Crop, acres, year | Records filed acres bound to history; idempotent re-file replaces |
| Apply or elect a program | Stacking map > program | Program, answers | Records the application and election; refuses conflicts |
| Close program documents | Documents checklist | Program or explicit documents, references | Marks filed and closed documents; refuses missing or duplicate ones |
| Read spot-check readiness | Spot-check panel | - | Planted evidence, tolerance band, over/under status, and what is compared |
| Open a receivable | Receivables strip | Program, year | Shows pending balance, haircut, due year/day |
| Read payment | FSA card | - | Cash at payment versus receivable, with the settled amount |

- **Acreage wizard controls:** crop is a picker from planted crops; acres is a bounded number prefilled from planted history with the source shown beside it and a thousands separator; year is a select defaulted to the current program year; each step's Back is reversible and the review step restates every value.
- **Document and election controls:** the document is a picker from the required list with filed, closed or missing shown; the reference is a bounded text field; the election is a radio pair where the conflicting program stays listed disabled with the conflict reason.

## Screens and panels

- **FSA card (always visible):** base acres, APH band, a filed-versus-planted bar per crop, and three deadline chips (election, report, payment) that turn amber inside a week.
- **Acreage wizard:** one decision per step - crop, acres (prefilled from planted history with the source shown), year, review - each with a back that is reversible and a one-line "what this does".
- **Spot-check readiness panel:** "Planted this year: 182 acres. Filed: 180. Difference: 1.1% - inside the 5% tolerance." with a table of crop, planted evidence source, filed acres, difference and status.
- **Documents checklist:** one row per required document with filed, closed, or missing, a reference field, and a close action.
- **Stacking map:** program tiles connected when they can stack, with a conflict line between incompatible ones and a reason on each line.
- **Receivables strip:** each pending payment with amount, haircut, net, due date, and a settled-versus-estimate marker.
- **Empty state:** "No acreage filed yet. Start with the crop you planted; the wizard prefills from your field history."

## Feedback and consequences

- **Before commitment:** the filed acres against planted evidence, the tolerance band and the percentage difference, the programs affected, and the estimate of payment or withholding.
- **After commitment:** journal lines such as "Filed 180 acres of corn; planted history says 182; spot check at payment will compare against 182"; inbox entries link to the FSA card.
- **Warnings:** report deadline in three days; filed acres outside tolerance; a document still open before payment; an election that conflicts with another program; a receivable past its due day.
- **Never hide:** that the tolerance is a percentage of planted acres, that a payment is withheld rather than cancelled, or that a number is an estimate until payment settles.

- **In-dialog receipt:** filing ends with a receipt: crop, acres filed, planted evidence, the tolerance comparison, the programs affected and the payment estimate or withholding - plus `Do another`; the FSA card and spot-check panel update on the same screen.
- **Deal before commitment:** the wizard's review step shows filed versus planted per crop, the percentage difference with the acres behind it, and the payment estimate with its estimate marker, together - never the acres alone at the moment of confirm.

## Progression and unlocks

- **New player:** one crop, one report, one payment; the wizard teaches the filed-versus-planted idea.
- **Mid game:** document closure, a second program, and a stacking conflict to resolve.
- **Later:** multiple programs with stacked eligibility, receivables across a year boundary, and a spot-check history that the recap can compare.

## Failure and recovery

- "You filed 200 acres but only 182 are planted. At payment the check may withhold the difference." -> an edit action with the evidence shown.
- "This report is past the report deadline. Late filing may reduce the payment." -> the consequence in money, and a file-anyway action.
- "Program documents are not closed: conservation plan is missing. Payment release waits on it." -> the checklist row and its close action.
- "ARC and PLC cannot both be elected for the same crop year." -> the two tiles with the conflict and a switch action.
- "The receivable's haircut is 4.3% - applied to the $1,240 pending balance, not just quoted." -> the strip shows both numbers.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Filing, closing and elections are desk actions the owner does; there is no crew to assign.
- Standing obligations appear as work orders only where the engine schedules them; the desk shows the due date and who or what is responsible.
- The Night pass settles payments and ages receivables; the morning shows a notice with the settled amount and the reason for any withholding.

## Accessibility and comfort

- Full keyboard path: Programs desk -> FSA card -> wizard -> review -> confirm; focus is trapped and restored.
- No color-only status: deadlines, tolerance, stacking and withholding each carry an icon and a word.
- Percentages always show the acres behind them: "1.1% (2 acres of 182)".
- The stacking map has a list view; the spot-check table is sortable and has a text summary.
- Reduced motion removes the bar and map transitions; the numbers are final.
- 8th-grade copy; "APH", "base acres", "tolerance", "sequestration" and "haircut" are explained on first use.
- 360 px: the FSA card, wizard steps and spot-check table stack to one column with no horizontal overflow; 44 px targets on wizard navigation and the close-document action; axe has no serious/critical violations on the Programs desk and inside the wizard; the tolerance band's accessible name includes the percentage and the acres it shows.

- **One date, one field:** where two deadline authorities disagree, both chips are keyboard-reachable and each carries its source in its name, so a screen-reader user hears "report deadline, day 259, per program calendar" and "day 262, per field office note" rather than one anonymous date.

## Player mental model and learnability

- **Prerequisites:** a government program pays based on what you planted and reported; reporting happens before payment; a checker may compare the report to the ground.
- **Likely misconception:** that filing more acres earns more money. The correction is the over-filing warning and the spot-check panel showing that excess acres can withhold payment.
- **First success:** file one report that matches planted history and see the payment estimate with a green tolerance band.
- **Teaching order:** what the program pays, then file a report, then see the tolerance comparison, then close documents, then stacking, then receivables.
- **Safe practice:** practice mode with a forgiving year; a report can be re-filed before the deadline; an election can be switched before it settles.

## Usability risks

- **Filed acres are assumed to be independent of planted acres** - prevention: the wizard prefills from history and shows the source next to the number; recovery: an edit that reopens the spot-check panel.
- **The tolerance is read as a hard pass** - prevention: the panel says "within tolerance today; the check uses payment-day evidence"; recovery: the evidence table.
- **A withheld payment looks like a lost payment** - prevention: the notice says "withheld", the amount, and the recovery path; recovery: the FSA card's pending row.
- **Two dates are trusted as one** - prevention: where the UI shows a deadline it names its source ("report deadline: day 259"), and if two authorities disagree it shows both with a "confirm with your office" note rather than picking one.
- **A deadline with two disagreeing sources is acted on as one date** - prevention: the plan queue lists both dates until one is confirmed; recovery: the chip's source note says which office to confirm with.
- **A missing planted figure is read as zero acres** - prevention: the wizard shows "planted history unavailable" and refuses to prefill rather than defaulting to 0; recovery: the field status read supplies the evidence.
- **The Close documents button is disabled with no visible reason** - prevention: the missing document or reference is named beside it; recovery: the row links to the field that needs it.
- **The haircut is read as a fee already charged** - prevention: the receivable strip labels it "applied at payment" with the pending balance it will reduce; recovery: the settled line shows the net after it posts.

## Emotional experience and pacing

- **Before:** mild dread of paperwork, then reassurance as the desk shows the picture in one place.
- **During:** steady diligence, with a small tension spike on the spot-check panel.
- **After:** relief when the tolerance band is green and the payment lands; resolve when a withholding appears with a fix.
- **Peak and ending:** the peak is payment day with everything matching; the ending is the receivable strip settling and the season recap. Remove the helpless feeling: every refusal must name what to do.

## Juice and feedback moments

- **Report filed** (level 2): the filed marker stamps and the tolerance band settles to its color and label; reduced motion: static marker and band; sound: a soft stamp, opt-in.
- **Spot check passes** (level 3): the payment line settles and the withheld row reads zero; reduced motion: final numbers; sound: a short confident chime, opt-in.
- **Stacking conflict** (level 2): the two tiles hold with a calm amber line and the reason; reduced motion: static line; sound: one low note, opt-in.
- **Deadline approaching** (level 1): the deadline chip ticks from days to hours with a neutral tone; reduced motion: static chip; sound: none.

## Open questions

- Is the 5% tolerance more clearly taught as a percentage, as acres, or as a money range?
- Should the spot-check panel show the exact planted evidence by default, or only after the student asks "why"?
- Do students understand a receivable as money owed later, or does it need a calendar metaphor?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The FSA card shows filed versus planted acres per crop before any report is filed.
- [ ] The spot-check panel shows the tolerance as a percentage with the acres behind it and the evidence source.
- [ ] An over-filed or under-filed report is flagged before payment day, not only at payment.
- [ ] Document closure lists each required document and refuses a missing one by name.
- [ ] A stacking conflict is shown before the application, with the conflicting programs named.
- [ ] Payments distinguish cash-at-payment from receivables, and a haircut shows the balance it applies to.
- [ ] Every deadline names its source, and conflicting deadline authorities are shown as both, never silently reconciled.
- [ ] Each stage (orientation, filing, spot check, closure, stacking, receivables) has a player-facing surface with an enabling action.
- [ ] No raw tool name, JSON, program id or document id appears on the Programs desk; programs read by name and year.
- [ ] Crop, acres and year are bounded, unit-labelled and defaulted (planted history, current program year); the reference text is bounded.
- [ ] The wizard review shows filed versus planted, the tolerance with acres, and the payment estimate marker together before confirm.
- [ ] Filing ends in an in-dialog receipt with `Do another`, and the payment line distinguishes withheld from cancelled.
- [ ] A conflicting election is disabled with its reason listed; a missing document refusal names the document.
- [ ] An unavailable planted figure is worded, never shown as 0 acres.
- [ ] The desk and wizard render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: filing 200 acres against 182 planted shows the tolerance difference before payment day, and a withheld payment keeps its recovery path.

## Core dependencies (out of scope)

- Tolerance rounding, planted-acres precedence, payment formulas, sequestration, haircuts and receivable rollover are engine math; the UI displays them.
- Which deadline authority is authoritative is an engine question; until it is settled the UI must show both without inventing agreement.
- Program eligibility gates (AGI, base acres, conservation) and stacking rules are engine truth.
- If the engine does not publish a projected payment before settlement, the card shows "estimate unavailable" rather than a made-up number.
