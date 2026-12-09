# FSA ARC/PLC program - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/program-01-fsa-arc-plc.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the election, acreage report, document close and payment tools exist and deadlines reach the dashboard, but there is no program file, eligibility meters, payment calculator, spot-check card or document checklist.

## What the prompt asks for

- Make ARC/PLC understandable: what it is, who qualifies and how the payment is calculated.
- Show eligibility clearly: the $900,000 AGI ceiling and the $125,000 payment limit.
- Make the deadline sequence impossible to miss: enrol by day 30, report acreage by day 137, payment day 215.
- Make the 85% base-acre factor and payment computation legible without a spreadsheet.
- Explain the acreage spot check (5% tolerance) and what happens if it fails.
- Show that documents must be closed before any payment.
- Make the payment post exactly once and be visible in the ledger and Inbox.
- Make a missed deadline or rejected enrolment recoverable and clearly explained.
- Provide a programs card, eligibility panel, deadline timeline, payment calculator, spot-check card, document checklist, payment statement and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Government programs card / program file | no | partial | no | No Finance section exists in Guided Farm; `get_programs` is one tool among hundreds in More tools (`tool-index-dialog.tsx`) and Manual (`PlayScreen.tsx` tool browser) |
| Enrol with an ARC/PLC election | partial | yes | no | `apply_grant` form with program_id/election/crop/filedAcres (`programs.ts:512-551`) reachable only through More tools or Manual |
| Report acreage | partial | yes | no | `file_acreage_report` tool (`finance.ts:1735`) in More tools/Manual |
| Close program documents | partial | yes | no | `close_program_documents` tool (`programs.ts:1804`) in More tools/Manual |
| Eligibility meters (AGI, payment limit) | no | no | no | Eligibility is computed inside `apply_grant` (`programs.ts:1246-1256`) and returned in the tool result, not shown as meters |
| Deadline timeline with consequences | partial | partial | no | Deadlines render as rows with kind/days/amount (`journal-panel.tsx` DeadlinesTab, `evidence-lists.tsx`); no consequence text or action per deadline |
| Payment estimate / calculator | no | no | no | No estimate is surfaced before applying |
| 85% base-acre factor explanation | no | no | no | Base-acre math is internal to the tool response |
| Spot-check card (5% tolerance) | no | no | no | No variance or status view |
| Document checklist | no | no | no | Documents are a single tool call; no checklist UI |
| Payment statement | partial | partial | no | `get_fsa_payment` returns the payment; Inbox holds the text and the ledger line exists server-side but is not shown in a statement view |
| Payment history | no | no | no | No program history panel |

## Gaps

- No program file or card: the entire ARC/PLC year is only discoverable by searching raw tool names.
- No eligibility meters for the $900,000 AGI ceiling or $125,000 payment limit, and no plain explanation of the 85% base-acre factor.
- Deadlines appear as generic rows without their consequence or a button to act.
- No payment estimate before enrolling, no spot-check card, no document checklist.
- No payment statement (gross, deductions, net, posted date, ledger link) and no once-only confirmation in the UI.
- No history and no empty state ("No base acres yet").

## Proposed UX

- **Finance → Government programs** card: program name, status (Not enrolled / Enrolled / Reported / Paid / Rejected), next deadline in days and estimated payment.
- **Program file** dialog with tabs: Overview, Eligibility, Deadlines, Documents, History.
- **Eligibility panel**: an AGI meter against $900,000, a payment-limit meter against $125,000, and base acres with the 85% factor applied and explained in one sentence.
- **Deadline timeline**: day 30, day 137, day 215 as cards with icon, days remaining, "what happens if missed" and the enabling action.
- **Payment calculator**: base acres × 85% × guarantee factors, with a plain-language sentence and a range labelled "estimate".
- **Spot-check card**: 5% tolerance, current variance, status (pass / at risk / failed) and what a failure means.
- **Document checklist**: each document with status and the "close before payment" rule.
- **Payment statement**: gross, deductions, net, posted date and a ledger link; a duplicate claim shows "This year's payment was already issued - no second payment."
- **Empty state**: "No base acres yet - the program opens after your first eligible crop year."
- Primary flow: letter → program file → eligibility → enrol → report acreage → close documents → payment statement → history.

## Data and server needs

- `ProgramFileView` per program: status, deadlines with consequences, base acres, AGI and payment-limit values, estimated payment range, spot-check status, document checklist and history.
- `ProgramPaymentView`: gross, deductions, net, posted day and ledger entry id.
- The server already computes eligibility and the signup window inside `apply_grant` (`programs.ts:1182-1310`); expose a read-only `get_programs` projection with the same fields rather than duplicating the math in the client.
- Protocol: `ProgramFileView`, `EligibilityMeterView`, `ProgramDeadlineView`, `PaymentEstimateView`, `SpotCheckView`, `DocumentChecklistView`, `ProgramPaymentView`.
- Routes: `GET /api/sessions/:id/programs`, `GET /api/sessions/:id/programs/:programId`, `GET /api/sessions/:id/programs/:programId/history`; actions remain the existing tools through `POST /api/sessions/:id/turns`.
- Redactions: Records skips `evidence`, `market` and `notices` (`records.ts:15-29`); the program file must be served deliberately. `redactSeeds` (`observation.ts:22-36`) does not affect program data.

## Accessibility

- Keyboard path through the program file and each form.
- Deadlines use icon + text + colour, with a table view listing them all.
- Units are $, acres, days and percentages with words; the payment calculator shows its formula in plain language.
- AGI and payment-limit meters have screen-reader labels; the timeline honours reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can enrol, report acreage, close documents and collect a payment without the raw payload.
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
