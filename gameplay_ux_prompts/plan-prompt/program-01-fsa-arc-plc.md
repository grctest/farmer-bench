# FSA ARC/PLC program - gameplay UX prompt

> Adapted from `prompts/plan-prompt/program-01-fsa-arc-plc.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are standing in the FSA office with a folder of acreage records. ARC/PLC is the safety net that pays when prices or revenue fall, but only if you enrol, report your acres on time and close your paperwork. The fantasy is being a savvy farm operator who reads the fine print, hits the deadlines and collects a check that actually posts.

## Goals

- Make the program understandable: what ARC/PLC is, who qualifies, and how the payment is calculated.
- Show eligibility clearly: the $900,000 AGI ceiling and the $125,000 payment limit.
- Make the deadline sequence impossible to miss: enrol by day 30, report acreage by day 137, payment day 215.
- Make the 85% base-acre factor and payment computation legible without a spreadsheet.
- Explain the acreage spot check (5% tolerance) and what happens if it fails.
- Show that documents must be closed before any payment.
- Make the payment post exactly once and be visible in the ledger and Inbox.
- Make a missed deadline or rejected enrolment recoverable and clearly explained.

## Where it appears

- **Guided Farm:** Finance -> Government programs card; Inbox letters ("Enrolment opens", "Acreage report due", "Payment issued"); calendar/deadline rail; Plan-queue "Enrol in ARC/PLC", "Report acreage", "Close program documents"; journal.
- **Manual:** More Tools -> Government programs; program file; enrolment form; acreage report form; document checklist; payment history.
- **AI cockpit:** eligibility trace (AGI, payment limit), payment computation, deadline timeline, spot-check status, once-only settlement record.

## Core loop

1. **Notice** the enrolment letter and the deadline rail.
2. **Check** eligibility and base acres.
3. **Enrol** by day 30.
4. **Report** planted acreage by day 137.
5. **Review** the payment estimate and spot-check risk.
6. **Close** the required documents.
7. **Receive** the payment at day 215 and reconcile it.
8. **Repeat** next year with the history visible.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open program file | Programs card -> ARC/PLC | - | Terms, deadlines, eligibility |
| Enrol | Program file -> Enrol | Election choices | Enrolment recorded by day 30 |
| Report acreage | Program file -> Report acreage | Acres by crop | Acreage on record by day 137 |
| Correct report | Acreage record -> Correct | New acres | Updated within tolerance |
| Close documents | Program file -> Documents | Checklist | All required documents closed |
| Read payment | Inbox -> Payment statement | - | Payment amount and calculation |
| View history | Program file -> History | - | Past years, payments, rejections |

- The acreage report form lists each eligible crop as a row with a bounded whole-acre field (0 to the field's planted acres, unit chip "acres", defaulted from the planting record) and a live total against base acres; the election (ARC vs PLC) is a radio with the meaning of each option in one sentence, not a code.

## Screens and panels

- **Programs card:** program name, status (Not enrolled / Enrolled / Reported / Paid / Rejected), next deadline in days, and estimated payment.
- **Eligibility panel:** AGI meter against $900,000, payment-limit meter against $125,000, and base acres with the 85% factor applied.
- **Deadline timeline:** day 30, day 137, day 215 with icons, days remaining and what happens if missed.
- **Payment calculator:** base acres x 85% x the guarantee factors, with a plain-language sentence and a range labeled "estimate".
- **Spot-check card:** tolerance 5%, current variance, status (pass / at risk / failed), and what a failure means.
- **Document checklist:** each document with status and the "close before payment" rule.
- **Payment statement:** gross, deductions, net, posted date and ledger link.
- **Empty state:** "No base acres yet - the program opens after your first eligible crop year."

## Feedback and consequences

- **Before enrolling:** eligibility, deadlines, election meaning, and the fact that payment is not guaranteed.
- **Before reporting:** the 5% spot tolerance and the consequences of an inaccurate report.
- **After each step:** a stamped status ("Enrolled day 12"), Inbox letter and journal line.
- **Spot check failure:** "Acreage spot check failed - payment withheld. Correct your report or appeal." Non-destructive.
- **Documents open:** "Payment is on hold until documents are closed."
- **Payment day:** one ledger line and one Inbox statement: "ARC/PLC payment $8,420 posted."
- **Duplicate claim:** "This year's payment was already issued - no second payment."
- **Missed deadline:** "The day-30 enrolment window closed. Contact the FSA office for a late-filing path." Offer the next valid action.
- **The deal before the trigger:** the enrol form and the acreage report each show the year, election meaning, acres on record, fee or no fee, and the estimated payment range in one block before submit, with the range labelled "estimate - not guaranteed".
- **In-dialog receipt:** each submitted form keeps its stamped result ("Enrolled day 12", "Acreage reported day 134") with the reference and the next deadline, plus "View file" and "Done"; the payment statement is the final receipt with gross, deductions, net and ledger link.

## Progression and unlocks

- Appears after the first eligible crop year with base acres.
- Tutorial: read terms -> enrol -> report -> close documents -> collect.
- Later: compare elections across years, stay eligible under the AGI ceiling, and plan cash flow around payment day.
- The payment-history panel grows into a useful record over seasons.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Missed enrolment | "Day-30 deadline missed." | Late-filing path or wait for next year |
| Missed acreage report | "Day-137 report missing." | File a late report if allowed; note penalty risk |
| Over AGI ceiling | "Your AGI exceeds $900,000 - not eligible this year." | Plan for next year; no payment posts |
| Over payment limit | "The $125,000 payment limit was reached." | The remainder is capped, not paid |
| Spot check failed | "Acreage varies more than 5% - payment withheld." | Correct the report or appeal |
| Documents open | "Close all documents before payment." | Finish the checklist |
| Duplicate claim | "Already paid this year." | View history |
| No base acres | "No eligible base acres." | Enrol after an eligible year |

## Workers and automation

- The accountant contact can summarise eligibility and deadlines.
- Optional reminders: "Alert me 10 days before each FSA deadline".
- A plan-queue chore can prepare the documents, but the player signs and submits.
- No automatic enrolment or election changes.

## Accessibility and comfort

- Keyboard path through the program file and each form.
- Deadlines use icon + text + color; a table view lists them all.
- Units: $, acres, days, percentages with words.
- The payment calculator shows its formula in plain language.
- Screen-reader labels on the AGI and payment-limit meters.
- Reduced motion on the timeline.
- The program file is one Tab path: status header -> deadline timeline -> each form field -> primary submit; the AGI and payment-limit meters are labelled progressbars with text values ("$412,000 of $900,000"), and Escape leaves any form with focus returned to the step that opened it.
- At 360 px the eligibility meters, timeline and acreage rows stack with no horizontal overflow, the meters and document rows meet 44 px, and axe is clean on the program file and each form; the accessible names match the visible status words and deadline labels.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm has base acres and that a government program can pay after a bad price or revenue year.
- **Likely misconception:** enrolling guarantees a payment. ARC/PLC is a safety net, so the eligibility panel and payment estimate must say "not guaranteed".
- **First success:** enrol by day 30 and see the stamped status "Enrolled day 12" with the estimated payment range on the program file.
- **Teaching order:** what ARC/PLC is, eligibility against the $900,000 AGI ceiling and $125,000 limit, the three deadlines, the payment calculation, then the spot check.
- **Safe practice:** the tutorial year walks the checklist with the deadline rail visible, and every projection is labelled "estimate" until the statement posts.

## Usability risks

- **Missing the day-30 enrolment** - prevention: card countdown plus Inbox letters 10 days out; recovery: the late-filing path and next valid action from the FSA office.
- **Reporting acreage beyond the 5% tolerance** - prevention: the report form shows variance against base acres live; recovery: correct the report before the spot check, or appeal after a failure.
- **Treating the payment estimate as cash** - prevention: a range labelled "estimate" with the formula in plain language; recovery: the payment statement reconciles estimate and actual.
- **Expecting a second payment** - prevention: the history shows the paid year; recovery: the duplicate message links to history.
- **The payment estimate read as cash in hand** - prevention: the calculator shows a range, an "estimate - not guaranteed" tag and the formula sentence, never a single settled figure; recovery: the payment statement reconciles estimate and actual line by line.
- **A document or step disabled with no visible reason** - prevention: each checklist row states what it needs ("waiting on your signature", "needs the acreage report first") and the deadline it serves; recovery: the row links to the blocking step.
- **A missing base acre or AGI value read as zero** - prevention: an unknown value shows "not on file" rather than 0 or "$0", and the meters say so; recovery: the eligibility panel explains how the value gets recorded.

## Emotional experience and pacing

- **Before:** bureaucratic caution - a folder of acreage records and a deadline.
- **During:** focused paperwork with mild deadline pressure; each stamped step is a small relief.
- **After:** relief when the check posts; fairness, not confusion, when it is capped or rejected.
- **Peak and ending:** the payment statement posting is the peak; the year-history panel is the ending. Remove the feeling of not knowing why a payment differs from the estimate.

## Juice and feedback moments

- **Status stamp** (level 1): a stamp lands on the program file at each step ("Enrolled day 12"); reduced motion: instant label; sound: none.
- **Payment posted** (level 3): the amount rolls up on the Inbox statement and the ledger line lands; reduced motion: final amount highlighted; sound: mail chime, opt-in.
- **Deadline warning** (level 1): the next milestone on the timeline glows amber with days remaining; reduced motion: text only; sound: none.

## Open questions

- Do students understand the ARC versus PLC election after one year, or does it need a side-by-side comparison card?
- Is the 85% base-acre factor better taught as a bar or as a worked example in dollars?
- What should the late-filing path actually allow before it becomes a free pass?

## Acceptance criteria

- [ ] A student can enrol, report acreage, close documents and collect a payment without JSON.
- [ ] The AGI ceiling ($900,000), payment limit ($125,000) and 85% base-acre factor are visible and explained.
- [ ] The three deadlines are impossible to miss and each has a consequence.
- [ ] The spot-check tolerance (5%) and failure path are understandable and recoverable.
- [ ] Documents must be closed before payment, and the UI says so.
- [ ] The payment posts exactly once with a statement.
- [ ] A rejected or missed case is explained and suggests the next valid action.
- [ ] The AI cockpit can replay eligibility and the payment calculation.
- [ ] No raw tool name, JSON or status code appears on the program surface; statuses read "Enrolled", "Reported", "Paid", "Rejected".
- [ ] The estimated payment is shown as a labelled range with its formula, never as a settled amount.
- [ ] Each form ends in a stamped in-dialog receipt with the next deadline, and the file, forms and statement share one shell.
- [ ] Acreage fields are whole acres, bounded and unit-labelled, with the total checked against base acres before submit.
- [ ] At 360 px the program file has no horizontal overflow, targets are 44 px, axe is clean, and a test names the estimate-vs-statement reconciliation.
- [ ] An unknown AGI, limit or base-acre value reads "not on file", never zero.

## Core dependencies (out of scope)

- Base-acre records, AGI and payment-limit values, and the ARC revenue guarantee and maximum-payment factors.
- The spot-check mechanics and rejection code, Night payment posting and once-only guards.
- Program election persistence across years and NAV/scoring treatment.
