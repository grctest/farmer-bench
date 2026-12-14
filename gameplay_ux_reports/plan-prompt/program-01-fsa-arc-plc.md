# FSA ARC/PLC program - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-01-fsa-arc-plc.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - ARC/PLC is a real engine program with $900,000 AGI and $125,000 payment limits, an 85% base-acre factor, day 30/137/215 deadlines and a 5% spot check, and the Programs desk shows financial, timeline and spot-check sections - but there are no eligibility meters, no payment calculator, no ARC-versus-PLC choice, no document checklist state and no payment statement, so the "savvy operator" arc is unreadable.

## What the prompt asks for

- Make the program understandable: what ARC/PLC is, who qualifies, and how the payment is calculated.
- Show eligibility clearly: the $900,000 AGI ceiling and the $125,000 payment limit.
- Make the deadline sequence impossible to miss: enrol by day 30, report acreage by day 137, payment day 215.
- Make the 85% base-acre factor and the payment computation legible without a spreadsheet.
- Explain the acreage spot check (5% tolerance) and what happens if it fails.
- Show that documents must be closed before any payment.
- Make the payment post exactly once and be visible in the ledger and Inbox.
- Make a missed deadline or rejected enrolment recoverable and clearly explained.
- Provide the surfaces: Finance -> Government programs card, Inbox letters, calendar/deadline rail, plan-queue chores and journal; Manual More Tools -> Government programs with program file, enrolment form, acreage report, checklist and payment history; and an AI-cockpit eligibility trace, computation, timeline, spot-check status and once-only settlement record.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Programs card: name, status, next deadline in days, estimated payment | partial | partial | no | Records are grouped on the Programs desk (`programs-desk.tsx:444-476,537-591`) and the Timeline section reads dated fields (`154-206`); there is no one-line status card with next deadline and estimate |
| Eligibility panel: AGI meter vs $900,000, limit meter vs $125,000, base acres at 85% | no | no | no | Ceilings are engine constants (`programs.ts:294-296`) and the 85% factor is `programs.ts:302`; `programFinancials` can list AGI/limit rows only if a record already reports them (`program-plan.ts:220-304`), with no meter or ceiling |
| Deadline timeline day 30 / 137 / 215 with consequences | partial | partial | no | `TimelineSection` renders any dated field (`programs-desk.tsx:154-206`); canonical days exist (`programs.ts:122-127`; `calibrated-finance.ts:323`) but are not injected, and a consequence appears only when a penalty key shares the stem (`program-plan.ts:346-356`) |
| Payment calculator: base acres x 85% x factors, plain sentence, estimate range | no | no | no | `fsaPaymentReadout` computes base/planted/filed acres, reference and payment (`fsa.ts:44-140`); nothing renders it |
| ARC versus PLC election with meaning explained | partial | partial | no | `apply_grant` takes `answers.election ARC|PLC`, `answers.crop` (`programs.ts:503-540`); the wizard has no election step or comparison (`program-application-wizard.tsx:87-232`) |
| Enrol by day 30 | partial | partial | partial | The tool exists (`programs.ts:503`; alias `finance.ts:258`); the generic form shows no deadline or signup window (`action-dialog.tsx:133-211`), though a warning could come from `program-plan.ts:143-162` |
| Report acreage by day 137 with the 5% tolerance | partial | partial | partial | `file_acreage_report` (`finance.ts:1810-1860`); tolerance is `programs.ts:896` and `acreageSpotCheck` `1730-1770`; the form shows no live variance against base acres |
| Spot-check card: tolerance, variance, status, meaning | partial | partial | no | `SpotCheckSection` shows due day, days left, note and pass/fail (`programs-desk.tsx:208-264`); tolerance and variance are not shown and the failure path is not explained |
| Document checklist with "close before payment" | partial | partial | no | The wizard shows a generic checklist from evidence keys or defaults (`program-plan.ts:184-191`; `program-application-wizard.tsx:124-131`); `close_program_documents` exists (`programs.ts:1818`) but the UI shows no per-document status |
| Payment statement: gross, deductions, net, posted date, ledger link | partial | partial | no | Financials rows render payment/AGI/limit/premium/clawback and an estimate remaining (`programs-desk.tsx:106-152`; `program-plan.ts:255-304`); there is no statement or ledger link |
| Payment posts exactly once | partial | partial | partial | Engine guards with `fsa_paid:` keys and `FSA_ALREADY_PAID` (`programs.ts:1172,1520`) and once-keyed ledger posting (`transfers-night.ts:218`); the UI has no once-only receipt |
| Payment history across years | partial | partial | no | Records are grouped by kind (`programs-desk.tsx:471-476`); no per-year history view |
| Missed deadline / rejected enrolment explained and recoverable | partial | partial | partial | Deadline rows and `enablingTool` appear in results (`finance-desk.tsx:220-224`; `outcome-banner.tsx`); program codes are missing from `language.ts:3-38` and no late-filing path is offered |
| Inbox letters and deadline rail | partial | partial | no | Journal tabs include inbox and deadlines (`journal-panel.tsx:30,79`); Finance lists deadlines (`finance-desk.tsx:220-224,1021-1022`); no program-letter grouping |
| AI cockpit: eligibility trace, computation, once-only record | no | no | no | The cockpit renders job logs and a decision timeline only (`AIScreen.tsx:759-818`); program tools fall to `other` in `decision-trace.ts:20-94` |
| Tutorial: read terms -> enrol -> report -> close -> collect | no | no | no | Objectives stop at plant, tend, harvest, sell, day 7 (`tutorial.ts:70-107`) |
| Reminder 10 days before each deadline | no | no | no | No program reminder duty or alert preference exists in the UI |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The eligibility story is scattered: ceilings live in `programs.ts:294-296`, the factor in `302`, the reasons in `fsaEligibilityForState` (`323-360`), and the desk can only show whatever a record happens to report (`program-plan.ts:255-304`). Nothing compares the farm's AGI with $900,000 or its payment with $125,000 as meters.
- The 85% base-acre factor is never explained or applied on screen; a student sees a payment row without knowing where it came from (`programs.ts:302,367`).
- There is no payment calculator or plain-language formula, though the readout already returns reference, benchmark validation, spot cents, gross, sequestration and net (`fsa.ts:44-140`).
- The election is a hidden enum: `apply_grant` accepts ARC or PLC (`programs.ts:503-540`), but the wizard's program picker treats `arc_plc` as one row and never asks which election or which crop (`program-application-wizard.tsx:137-173`).
- The three deadlines are not injected into the timeline; it only shows dated fields a record already carries (`programs-desk.tsx:154-206`). Day 30, 137 and 215 exist as constants (`programs.ts:122-127`).
- The 5% tolerance and the failure consequence are not on the spot-check card (`programs-desk.tsx:208-264`), and `ACREAGE_SPOT_CHECK_FAILED` has no plain-language entry (`language.ts:3-38`).
- Documents have no visible state; `close_program_documents` resolves the transitive closure (`programs.ts:1818`), but the checklist is a static list of names.
- Payment reconciliation is missing: the estimate and the posted amount are never shown side by side, and the ledger line is not linked from the program record.
- Deadline pressure only reaches the player through the Finance deadline list and the journal; there is no day-30 countdown on the card and no late-filing action.

## Proposed UX

- **Finance -> Government programs card**: `ARC/PLC · Enrolled day 12 · next: acreage report in 54 d · est. payment $8,000-$9,200` with a status chip and a `Open file` button.
- **Program file page** with five stacked sections:
  - **Eligibility**: two meters - `AGI $420,000 of $900,000` and `Payment $12,000 of $125,000` - plus `Base acres 320 ac x 85% = 272 payment acres` and one sentence explaining each.
  - **Deadline timeline**: day 30 enrol, day 137 report, day 215 payment, each with an icon, days left, and `what happens if missed` in plain words.
  - **Election**: `ARC or PLC for corn` as two cards with a one-line difference and a recommended default labelled `not a guarantee`.
  - **Payment calculator**: `272 acres x 85% base x guarantee factors = $8,420`, a plain sentence and a range tagged `estimate`.
  - **Spot check**: `tolerance 5% · reported 300 ac · planted 320 ac · variance 6.3% · at risk`, and what failure withholds.
  - **Documents**: each required document with `filed / missing` and the rule `payment is on hold until all documents are closed`.
- **Inbox + journal**: one letter per milestone (`Enrolment opens`, `Acreage report due in 10 days`, `ARC/PLC payment $8,420 posted`) and one journal line per completed step with the stamped status.
- **Payment statement**: gross, sequestration deduction, net, posted day, and a link to the ledger row; `paid once for crop year 3`.
- **Primary flow:** read the card -> open the file -> check eligibility -> elect ARC or PLC -> enrol -> report acreage -> close documents -> read the statement -> reconcile.
- **Empty state:** `No base acres yet - the program opens after your first eligible crop year.`

## Data and server needs

- Project the FSA readout (`fsa.ts:44-140`) into `TurnContext` or a desk slice: eligibility reasons, base/planted/filed acres, reference and spot cents, benchmark validation, signup window, gross, sequestration and net.
- Publish `FSA_AGI_CEILING_CENTS`, `FSA_PAYMENT_LIMIT_CENTS`, `FSA_BASE_ACRE_FACTOR_PCT`, `ARC_REVENUE_GUARANTEE_PCT` and `ARC_MAX_PAYMENT_PCT` (`programs.ts:294-306`) to the client.
- Inject the three canonical deadlines into the record or timeline projection (`programs.ts:122-127`).
- Expose document state per program (`programs.ts:1818` closure markers `PROGRAM_DOCS_CLOSED_PREFIX`).
- Include the ledger row id in the payment result so the statement can link to it (`transfers-night.ts:218`).
- Add FSA and program tools to `decision-trace.ts:20-94`; `get_fsa_payment`, `file_acreage_report` and `apply_grant` all fall through to `other`.
- Add program codes to `language.ts:3-38` (`AGI_CEILING_EXCEEDED`, `MISSED_ENROLMENT`, `ACREAGE_SPOT_CHECK_FAILED`, `FSA_ALREADY_PAID`).

## Accessibility

- Keyboard path through the program file and each form; the election cards are radio buttons, not click-only divs.
- Deadlines use icon + text + colour, and a table view lists all three with day, days remaining and consequence.
- Units: `$`, acres, days, percentages spelled with words (`85% of base acres`).
- The payment calculator shows its formula in plain language and marks the range `estimate`.
- AGI and payment-limit meters have accessible names and values (`AGI, 420,000 dollars of a 900,000 dollar limit`).
- Reduced motion on the timeline removes the slide but keeps the day stamp (`juice.ts:7-23`).

## Player mental model and learnability

- **Prerequisites:** the student knows the farm has base acres and that a government program can pay after a bad price or revenue year.
- **Likely misconception:** enrolling guarantees a payment. ARC/PLC is a safety net, so the eligibility panel and payment estimate must say `not guaranteed`.
- **First success:** enrol by day 30 and see the stamped status `Enrolled day 12` with the estimated payment range on the program file.
- **Teaching order:** what ARC/PLC is -> eligibility against the AGI ceiling and payment limit -> the three deadlines -> the payment calculation -> the spot check -> the documents.
- **Safe practice:** a tutorial year walks the checklist with the deadline rail visible, and every projection is labelled `estimate` until the statement posts.

## Usability risks

- **Missing the day-30 enrolment** - prevention: card countdown plus Inbox letters 10 days out; recovery: the late-filing path and the next valid action from the FSA office.
- **Reporting acreage beyond the 5% tolerance** - prevention: the report form shows variance against base acres live; recovery: correct the report before the spot check, or appeal after a failure.
- **Treating the payment estimate as cash** - prevention: a range labelled `estimate` with the formula in plain language; recovery: the payment statement reconciles estimate and actual.
- **Expecting a second payment** - prevention: the history shows the paid year; recovery: the duplicate message links to history.

## Emotional experience and pacing

- **Before:** bureaucratic caution - a folder of acreage records and a deadline.
- **During:** focused paperwork with mild deadline pressure; each stamped step is a small relief.
- **After:** relief when the check posts; fairness, not confusion, when it is capped or rejected.
- **Peak and ending:** the payment statement posting is the peak; the year-history panel is the ending. Remove the feeling of not knowing why a payment differs from the estimate.

## Juice and feedback moments

- **Status stamp** (level 1): a stamp lands on the program file at each step (`Enrolled day 12`); reduced motion: instant label; sound: none.
- **Payment posted** (level 3): the amount rolls up on the Inbox statement and the ledger line lands; reduced motion: final amount highlighted; sound: mail chime, opt-in.
- **Deadline warning** (level 1): the next milestone on the timeline glows amber with days remaining; reduced motion: text only; sound: none.

## Open questions

- Do students understand the ARC versus PLC election after one year, or does it need a side-by-side comparison card?
- Is the 85% base-acre factor better taught as a bar or as a worked example in dollars?
- What should the late-filing path actually allow before it becomes a free pass?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can enrol, report acreage, close documents and collect a payment without JSON.
- [ ] The AGI ceiling ($900,000), payment limit ($125,000) and 85% base-acre factor are visible and explained.
- [ ] The three deadlines are impossible to miss and each has a consequence.
- [ ] The spot-check tolerance (5%) and failure path are understandable and recoverable.
- [ ] Documents must be closed before payment, and the UI says so.
- [ ] The payment posts exactly once with a statement.
- [ ] A rejected or missed case is explained and suggests the next valid action.
- [ ] The AI cockpit can replay eligibility and the payment calculation.

## Core dependencies (out of scope)

- Base-acre records, AGI and payment-limit values, and the ARC revenue guarantee and maximum-payment factors.
- The spot-check mechanics and rejection code, Night payment posting and once-only guards.
- Program election persistence across years and NAV/scoring treatment.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The eligibility story is scattered: ceilings live in `programs.ts:294-296`, the factor in `302`, the reasons in `fsaEligibilityForState` (`323-360`), and the desk can only show whatever a record happens to report (`program-plan.ts:255-304`). Nothing compares the farm's AGI with $900,000 or its payment with $125,000 as meters. - still open
  - The 85% base-acre factor is never explained or applied on screen; a student sees a payment row without knowing where it came from (`programs.ts:302,367`). - still open
  - There is no payment calculator or plain-language formula, though the readout already returns reference, benchmark validation, spot cents, gross, sequestration and net (`fsa.ts:44-140`). - still open
  - The election is a hidden enum: `apply_grant` accepts ARC or PLC (`programs.ts:503-540`), but the wizard's program picker treats `arc_plc` as one row and never asks which election or which crop (`program-application-wizard.tsx:137-173`). - still open
  - The three deadlines are not injected into the timeline; it only shows dated fields a record already carries (`programs-desk.tsx:154-206`). Day 30, 137 and 215 exist as constants (`programs.ts:122-127`). - still open
  - The 5% tolerance and the failure consequence are not on the spot-check card (`programs-desk.tsx:208-264`), and `ACREAGE_SPOT_CHECK_FAILED` has no plain-language entry (`language.ts:3-38`). - still open
  - Documents have no visible state; `close_program_documents` resolves the transitive closure (`programs.ts:1818`), but the checklist is a static list of names. - still open
  - Payment reconciliation is missing: the estimate and the posted amount are never shown side by side, and the ledger line is not linked from the program record. - still open
  - Deadline pressure only reaches the player through the Finance deadline list and the journal; there is no day-30 countdown on the card and no late-filing action. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
