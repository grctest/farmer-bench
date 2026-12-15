# FSA ARC/PLC program - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-01-fsa-arc-plc.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Programs desk has a searchable program file with financials, a timeline, a spot-check card and a NAV delta, the Money desk pins FSA deadlines once an ARC/PLC application exists, and a three-step Guided application wizard can open the grant form (`programs-desk.tsx:428-451`, `program-plan.ts:256-459`, `program-application-wizard.tsx:88-137`, `observe-alerts.ts:984-998`), but there is no eligibility meter, no payment-range calculator, no document checklist, no day-30/137/215 rail before enrolment, and the ARC-vs-PLC election is never explained in the UI.

## What the prompt asks for

- Make ARC/PLC understandable: what it is, who qualifies, how the payment is calculated.
- Show eligibility: the $900,000 AGI ceiling, the $125,000 payment limit and the 85% base-acre factor.
- Make the deadline sequence impossible to miss: enrol by day 30, report acreage by day 137, payment day 215, each with its consequence.
- Explain the 5% acreage spot check and what a failure does.
- Show that documents must be closed before payment, and that the payment posts exactly once into the ledger and Inbox.
- Enrolment form: election as a radio with a one-sentence meaning, not a code; acreage rows bounded by planted acres, unit chip "acres", live total against base acres.
- Payment calculator: base acres x 85% x guarantee factors, plain-language formula, a range labelled "estimate".
- Programs card: name, status, next deadline, estimated payment; spot-check card with tolerance, variance and status.
- In-dialog receipts with stamped status and next deadline; the payment statement is the final receipt with gross, deductions, net and ledger link.
- Make a missed deadline or rejected enrolment recoverable and explained; never a second payment.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Program file: terms, deadlines, eligibility | partial | partial | no | `programs-desk.tsx:604-760`; generic record fields |
| Status vocabulary (Not enrolled/Enrolled/Reported/Paid/Rejected) | no | no | no | raw `status` field only, if reported |
| Eligibility panel: AGI meter, payment limit, base acres | partial | partial | no | `program-plan.ts:221-305` reads only fields the record reports; ceilings `programs.ts:294-296` are never projected |
| AGI/limit meter as labelled progressbar | no | no | no | no meter component for programs; `MetricGauge` exists `common/game-ui.tsx:136` |
| 85% base-acre factor explained | no | no | no | engine-side only `programs.ts` |
| Deadline timeline day 30/137/215 with consequences | partial | partial | no | `TimelineSection` `programs-desk.tsx:163-215`; rail only after an application `observe-alerts.ts:984-998` |
| Deadline rail before enrolment | no | no | no | no FSA pin until `arc_plc:` exists |
| Election choice with meaning | no | no | no | no `apply_grant` entry in `action-fields.ts` or `action-catalog.ts`; meaning only in tool prose `programs.ts:508` |
| Acreage rows bounded by planted acres, live total | partial | partial | no | wizard acres is a free number input `program-application-wizard.tsx:207-220`; `file_acreage_report` field has acres unit `action-fields.ts:1038-1041` |
| Payment estimate range with formula | no | no | no | readout is a tool `finance.ts:1817-1905`; no desk renders it |
| Spot-check card: 5% tolerance, variance, status | partial | partial | no | due day/days left/note/status `programs-desk.tsx:217-273`; no tolerance or variance |
| Document checklist with blocking reasons | no | no | no | no required-documents list in the file; `close_program_documents` not in `action-catalog.ts` |
| Payment statement: gross, deductions, net, posted date, ledger link | partial | partial | no | financial rows `programs-desk.tsx:115-161`; no net statement or link |
| Duplicate payment prevented and explained | partial | partial | no | engine once-only guard; no UI message or history |
| Missed deadline explained with next valid action | partial | partial | no | late deadlines sort first `deadline-pin.ts:60-80`; no late-filing path card |
| Spot-check failure explained, non-destructive | partial | partial | no | `ACREAGE_SPOT_CHECK_FAILED` text `language.ts:111-113` |
| Guided hooks: Inbox letters, plan-queue chores, journal | partial | n/a | n/a | program hints `programs-desk.tsx:561-602`; no program suggestion in `suggestions.ts` |
| AI cockpit replays eligibility and payment | no | no | no | `decision-trace.ts` groups calls by domain only |

Legend: **yes** = the surface exposes the requirement with real state end to end; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- No eligibility meters: the desk prints AGI or a limit only when the record happens to carry such a field (`program-plan.ts:221-305`), and a missing value simply disappears instead of reading "not on file"; the $900,000 and $125,000 constants live only in the engine (`programs.ts:294-296`).
- No payment calculator or range: the state-backed readout is a non-payable tool (`finance.ts:1817-1905`) and no panel on the Programs file invokes it, so the player sees no estimate before committing.
- No election explanation: `apply_grant` has no field metadata at all, so ARC vs PLC would appear as a bare input key even though the tool description explains it in one line (`programs.ts:508`).
- The deadline rail is reactive: FSA election, acreage and payment pins appear only after an `arc_plc:` application exists (`observe-alerts.ts:984-998`), so the day-30 decision has no countdown beforehand.
- The spot-check card shows a due day and a pass/fail but never the 5% tolerance or the current variance, so "at risk" cannot be judged (`programs-desk.tsx:217-273`; tolerance in `fsa.ts:118-128`).
- Documents are abstract: the file lists no required documents and no per-document status, and `close_program_documents` has no guided entry (`programs.ts:1818-1930`).
- The payment is not a statement: no gross, sequestration deduction, net, posted date or ledger link; the financial rows are whatever cents fields the record carries (`programs-desk.tsx:115-161`).
- The acreage form is a free number: no bound against the field's planted acres, no live total against base acres, no per-crop rows (`program-application-wizard.tsx:207-220`; `action-fields.ts:1038-1041`).
- Nothing in Guided Farm teaches programs: no program suggestion branch (`suggestions.ts:100-461`), no program objective (`tutorial.ts:120-173`), and the Inbox surfaces only background deadline alerts.
- The wizard's program picker is a raw record list with ids leading (`program-application-wizard.tsx:149-174`), and its action choice can prefill an unrelated program action.
- The AI cockpit cannot replay the eligibility or payment computation.

## Proposed UX

- **Programs card per program** (ARC/PLC, CRP, others) with name, a status word from a fixed vocabulary, `Next deadline: day 30 - enrol - 12 days`, and `Est. payment $X-$Y (estimate)`.
- **Program file as one page**: a status header, the deadline timeline, then three sections - Eligibility, Payment estimate, Documents - sharing the same shell as the forms.
- **Eligibility panel**: `AGI $412,000 of $900,000` and `Payments this year $18,000 of $125,000` as labelled progressbars with text values, `Base acres 240 x 85% = 204 payment acres` with a worked example in dollars, and `not on file` in place of any missing value.
- **Deadline timeline**: three milestones (day 30 enrol, day 137 report acreage, day 215 payment) with icon + text + colour, days remaining, and the consequence of missing each; a table view lists them all.
- **Payment calculator**: `204 payment acres x $4.30/acre guarantee factor x price ratio = $X-$Y` with the formula in plain words and the tag `estimate - not guaranteed`; the range is never a single settled figure.
- **Election form**: two radio rows - `ARC - pays when county revenue falls` and `PLC - pays when the price falls` - with the one-year trade-off in a sentence and the current election marked.
- **Acreage report form**: one row per eligible crop, `POTATOES - planted 120 ac - [120] acres - total 120 of 240 base`, whole acres bounded 0..planted, with a live variance chip `within 5%` or `12% over - spot check risk`.
- **Spot-check card**: `Tolerance 5% · reported 120 ac · planted evidence 128 ac · variance 6.7% - at risk`, and a failure card `Payment withheld - correct the report or appeal` with the two verbs.
- **Document checklist**: each document with `filed / missing / waiting on your signature`, the deadline it serves, and a link to the step that closes it; the payment is visibly on hold until all are closed.
- **Payment statement**: `Gross $8,900 - sequestration $480 - net $8,420`, posted day 215, with a ledger link and `paid once this year`.
- **In-dialog receipts**: each submitted form keeps its stamp (`Enrolled day 12`), reference and next deadline with **View file** and **Done**.
- **Guided hooks**: Inbox letters at enrolment open, 10 days before each deadline and payment issued; a plan-queue chore can prepare documents, but the player signs and submits.
- **AI cockpit** gets a program trace: eligibility inputs and reasons, payment factors, spot-check result and the once-only settlement record.

## Data and server needs

- Project the FSA constants ($900,000 AGI ceiling, $125,000 limit, 85% factor, 5% tolerance) into the program view so meters can state them without the client hard-coding them.
- Project the `get_fsa_payment` readout onto the program file: election, eligibility reasons, base/planted/filed acres, benchmark, gross, sequestration and net, already computed at `finance.ts:1817-1905`.
- Add election options and acreage bounds to the action field metadata (`action-fields.ts`).
- Give `close_program_documents` a guided entry and project the required-document closure status per program.
- Add a ledger link and posted date to the payment row.
- Add `not on file` semantics for absent AGI, limit or base-acre values instead of dropping the row.
- Add a late-filing path action or an explicit `no late path this year` reason.
- Add program suggestions and an Inbox letter vocabulary.

## Accessibility

- The program file is one Tab path: status header -> deadline timeline -> each form field -> primary submit; Escape leaves any form with focus returned to the step that opened it.
- The AGI and payment-limit meters are labelled progressbars with text values (`$412,000 of $900,000`), and colour is never the only carrier of a deadline or spot-check state.
- Units are always written: $, acres, days, percentages with words; the payment formula is a sentence, not only an expression.
- At 360 px the eligibility meters, timeline and acreage rows stack with no horizontal overflow; meters and document rows meet 44 px; axe is clean on the program file and each form; accessible names match visible status words and deadline labels.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm has base acres and that a government program can pay after a bad price or revenue year.
- **Likely misconception:** enrolling guarantees a payment. ARC/PLC is a safety net, so the eligibility panel and payment estimate always say `not guaranteed`.
- **First success:** enrol by day 30 and see the stamped status `Enrolled day 12` with the estimated payment range on the program file.
- **Teaching order:** what ARC/PLC is, eligibility against the AGI ceiling and payment limit, the three deadlines, the payment calculation, then the spot check.
- **Safe practice:** the tutorial year walks the checklist with the deadline rail visible, and every projection is labelled estimate until the statement posts.

## Usability risks

- **Missing the day-30 enrolment** - prevention: card countdown plus Inbox letters 10 days out; recovery: the late-filing path and next valid action from the office.
- **Reporting acreage beyond the 5% tolerance** - prevention: the report form shows variance against planted evidence live; recovery: correct the report before the spot check, or appeal after a failure.
- **Treating the payment estimate as cash** - prevention: a range labelled `estimate - not guaranteed` with the formula in plain language; recovery: the payment statement reconciles estimate and actual line by line.
- **Expecting a second payment** - prevention: the history shows the paid year and the statement says `paid once`; recovery: the duplicate message links to history.
- **A document or step disabled with no visible reason** - prevention: each checklist row states what it needs and the deadline it serves; recovery: the row links to the blocking step.
- **A missing base-acre or AGI value read as zero** - prevention: unknown values read `not on file`, and the meters say so; recovery: the panel explains how the value gets recorded.

## Emotional experience and pacing

- **Before:** bureaucratic caution - a folder of acreage records and a deadline.
- **During:** focused paperwork with mild deadline pressure; each stamped step is a small relief.
- **After:** relief when the check posts; fairness, not confusion, when it is capped or rejected.
- **Peak and ending:** the payment statement posting is the peak; the year-history panel is the ending. Remove the feeling of not knowing why a payment differs from the estimate.

## Juice and feedback moments

- **Status stamp** (level 1): a stamp lands on the program file at each step (`Enrolled day 12`); reduced motion: instant label; sound: none.
- **Payment posted** (level 3): the amount rolls up on the statement and the ledger line lands; reduced motion: final amount highlighted; sound: mail chime, opt-in.
- **Deadline warning** (level 1): the next milestone on the timeline turns amber with days remaining; reduced motion: text only; sound: none.

## Open questions

- Do students understand the ARC versus PLC election after one year, or does it need a side-by-side comparison card?
- Is the 85% base-acre factor better taught as a bar or as a worked example in dollars?
- What should the late-filing path actually allow before it becomes a free pass?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can enrol, report acreage, close documents and collect a payment without JSON.
- [ ] The AGI ceiling, payment limit and 85% factor are visible and explained.
- [ ] The three deadlines are impossible to miss and each has a consequence.
- [ ] The spot-check tolerance and failure path are understandable and recoverable.
- [ ] Documents must be closed before payment, and the UI says so.
- [ ] The payment posts exactly once with a statement.
- [ ] A rejected or missed case is explained and suggests the next valid action.
- [ ] No raw tool name, JSON or status code appears on the program surface; statuses read `Enrolled`, `Reported`, `Paid`, `Rejected`.
- [ ] The estimated payment is a labelled range with its formula, never a settled amount.
- [ ] Each form ends in a stamped in-dialog receipt with the next deadline, and the file, forms and statement share one shell.
- [ ] Acreage fields are whole acres, bounded and unit-labelled, with the total checked against base acres before submit.
- [ ] At 360 px the program file has no horizontal overflow, targets are 44 px, axe is clean, and a test names the estimate-vs-statement reconciliation.
- [ ] An unknown AGI, limit or base-acre value reads `not on file`, never zero.

## Core dependencies (out of scope)

- Base-acre records, AGI and payment-limit values, and the ARC revenue guarantee and maximum-payment factors.
- Spot-check mechanics and rejection codes, Night payment posting and once-only guards.
- Program election persistence across years and NAV/scoring treatment.
