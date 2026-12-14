# Government direct credit - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-11-government-direct-credit.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the underwriting path exists end to end in the engine (denial gate, products, caps, lag, disbursement, debt), but Guided Farm has no credit surface at all: the plan and cash-flow evidence are raw tool forms, and the decision and funds days appear only as a generic deadline.

## What the prompt asks for

- Make the denial gate honest: the guaranteed product is a fallback after a commercial no, not a shortcut.
- Turn the farm plan and cash-flow evidence into a completable checklist, not a mystery upload.
- Show the decision timeline and the disbursement lag so the student plans around the wait.
- Guarantee one application, one decision, one disbursement and one debt record.
- Teach that guaranteed credit is still debt with terms, not a grant.
- Guided Farm: a `Credit` section in the Money desk with eligibility, plan readiness, decision day and funds day; events in Inbox and on the Deadline wall.
- Manual: credit application actions with a product picker, plan evidence picker, read-only status, and `get_credit_status` beside the form.
- AI cockpit: an Application tracker with product, denial evidence, plan checklist, decision, lag, disbursement and the model's calls.
- Screens: credit header, eligibility checklist, farm plan panel, cash-flow panel, decision card, disbursement timeline, debt card, Records > Credit and an empty state.
- Feedback: cap, rate, term, lag and plan items before applying; one application id and decision day; approval terms before acceptance; one cash line and one debt row at funding.
- Failure: specific, recoverable messages for no denial, missing plan item, pending duplicate, horizon overrun and short repayment.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Honest denial gate for government direct | no | partial | no | `creditDecision` refuses until a commercial denial is recorded (`credit.ts:300-340`); only an adverse `request_credit` writes the authoritative denial (`finance-credit.ts:335-370`); a claimed denial is advisory-only (`finance-credit.ts:735-780`) |
| Eligibility checklist with cap, rate, lag and plan items | no | partial | no | `get_credit_status` derives rating, denial, filings and pending disbursements (`registry/finance.ts:1141-1230`); no desk reads it |
| Farm plan and cash-flow evidence visible and persisted | no | partial | no | `record_farm_plan` / `get_farm_plan_status` (`registry/farm-plan.ts:22-140`); verified projection artifact via `file_lender_package` (`finance-credit.ts:599-680`) |
| Apply with preview and confirmation | no | partial | no | `request_credit` (`finance-credit.ts:173-570`) is only in the All-tools list; `action-catalog.ts` has no finance action; `ActionDialog` preview exists only for catalog actions (`action-dialog.tsx:133-151`) |
| Decision day and funds day shown before commit | no | partial | no | the tool returns `lagDays` and schedules the disbursement (`finance-credit.ts:381-420`, `finance-credit.ts:537-561`); the UI only shows a generic scheduled deadline (`observe-alerts.ts:424-471`) |
| Exactly one application, decision, disbursement and debt | no | partial | no | `DUPLICATE_CREDIT_REQUEST` per product per year (`finance-credit.ts:203-228`); Night issues the term loan (`finance.ts:820-900`) |
| Guaranteed credit shown as debt after funding | partial | partial | no | funded loans appear in the Loans table (`finance-desk.tsx:1089-1169`) but there is no debt card with first payment at the funds moment |
| Product comparison | no | no | no | product caps and rates live in engine constants (`credit.ts:99-121`); no read-only catalogue view |
| Records > Credit with status links | no | partial | no | Records groups raw records by kind (`records-dialog.tsx`); no credit-specific filter or link |
| Empty state that teaches the gate | no | no | no | no credit section exists in the Money desk (`finance-desk.tsx:538-724`) |
| Cockpit tracker of one application | no | no | partial | `AIScreen.tsx:167-213` log/timeline text; decision trace only on the run detail page (`RunDetail.tsx:553`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- No `Government-backed credit` row or `Credit` section anywhere in the Money desk: the desk stops at Credit line, Borrowing base and Co-op capital (`finance-desk.tsx:538-724`).
- The denial-to-eligibility story is invisible. `get_credit_status` computes `denialOnRecord`, filings and the authoritative product (`registry/finance.ts:1141-1230`) but nothing renders it, so the gate reads as an arbitrary lock.
- The farm plan is a persisted engine object (`farm-plan.ts`) with no screen; the player cannot see, edit or complete it outside a tool form.
- The cash-flow projection is a verified accountant artifact (`finance-credit.ts:640-680`), yet nothing explains that `manage_consultation` is the path to it - the most likely "mystery upload".
- Applying is a multi-tool sequence (`request_credit`, `record_farm_plan`, `file_lender_package`, `get_credit_status`, `get_lender_status`) with no wizard, no product picker and no review step.
- The approval is not an offer the player accepts: `request_credit` schedules the disbursement immediately (`finance-credit.ts:537-547`), so there is no moment to read amount, rate, term and funds day before commitment.
- The lag warning is a hard refusal (`LEAD_TIME_EXCEEDS_HORIZON`, `finance-credit.ts:398-420`), not the prompt's "warn, read, Continue" - a student who applies late gets a rejection instead of a choice.
- A pending disbursement shows only as a bare `scheduled:` deadline; there is no `Pending - decision day N` or `Approved - funds day M` card.
- At funding there is no debt card with principal, rate, term, first payment or total cost; the row simply appears in the Loans table.
- No product comparison view: caps, rates, lags and requirements are engine constants with no read tool exposing them side by side (`credit.ts:99-121`).
- `explainCode` has no copy for `CREDIT_DENIED`, `DUPLICATE_CREDIT_REQUEST`, `LEAD_TIME_EXCEEDS_HORIZON`, `ADVISORY_ONLY` or `MISSING_DOCUMENT` (`language.ts:47-57`).

## Proposed UX

- **Money desk > `Credit` section** with three rows: `Commercial` (`Denied · day 12` or `Available`), `Government-backed` (`Eligible` / `Needs a denial first` / `Needs plan items`), and a summary line `Plan 4 of 5 · Decision day 20 · Funds day 34`.
- **Eligibility checklist:** four rows - commercial decision, farm plan, cash-flow statement, product cap - each `Done`, `Missing` or `Not needed` in words, with a `Fix` link that opens the exact field.
- **Farm plan panel:** a simple persisted form with sections `What you grow`, `What you owe`, `What you expect`, and a saved-evidence list with dates; never free text in a tool argument.
- **Cash-flow panel:** a small table of expected inflows and outflows with the projected low point, the assumptions, and a `Stress test` toggle for a bad season.
- **Apply wizard:** product picker (cap, rate, term, lag per card) → amount → plan evidence review → timeline review (`Applied today · Decision in 45 days · Funds after acceptance`) → warning if the funds day passes the season end with an explicit `Continue` → confirm.
- **Decision card:** `Pending`, `Approved` or `Declined` with reasons and next steps; on approval, amount, rate, term and funds day before `Accept offer`.
- **Disbursement timeline:** a text list plus stepper - applied → decided → accepted → funds day - with the current step highlighted and dates.
- **Debt card after funding:** principal, rate, term, payment schedule, first payment date, total cost and `Repay`.
- **Records > Credit:** every application with product, status, decision day, funds day and links to its receipt and debt row.
- **Empty state:** "No government-backed credit. If your bank declines, you may be able to apply for a guaranteed product with a farm plan."
- **Manual:** a product picker fed by the credit product list, a read-only status side panel (`get_credit_status`, `get_lender_status`) and the raw form one layer down.
- **AI cockpit:** an Application tracker built from the transcript - product, denial evidence, plan checklist, decision, lag, disbursement - with the model's calls and the enabling tool for each rejected step.

## Data and server needs

- Project a `credit` desk slice into `TurnContext`: rating, denial on record, authoritative product, filed documents, plan readiness, pending disbursements (`id`, `productId`, `amountCents`, `dueDay`), caps, rates, terms and lags.
- Expose the credit product catalogue read-only (cap, rate, term, lag, requirements) from `credit.ts` constants so the comparison view never hardcodes numbers.
- Project farm-plan status (`plans`, `current`, `alerts`) and the projection-artifact state from `farm-plan.ts` and `lenderFiledDocuments`.
- Add an `Accept offer` step or a two-phase application so the player can read terms before the disbursement is scheduled (currently `request_credit` schedules immediately, `finance-credit.ts:537-547`).
- Carry `productId`, amount and application id on the scheduled-disbursement deadline so the wall can name the application (`observe-alerts.ts:424-471`).
- Add catalog actions `credit-apply`, `credit-status`, `farm-plan`, `lender-package` with property keys the ActionDialog can prefill.
- Keep caps, eligibility, denial authority and lag engine-owned; no route may accept a caller rate, cap or `denialOnRecord`.

## Accessibility

- The timeline is a text list with dates as well as a visual stepper, so it is readable without colour or position.
- Each checklist row states `Done` or `Missing` in words, with an icon; no colour-only status.
- Amounts include separators and units; `rate` is explained with one worked example (`$10,000 at 5% costs about $500 a year`).
- Keyboard path through the wizard with a review step before submit; focus returns to the credit row; `Escape` exits without submitting.
- Reduced motion removes stepper animation only; the decision and funds dates never animate away.

## Player mental model and learnability

- **Prerequisites:** the student knows a bank can deny credit and that a loan is still debt.
- **Likely misconception:** guaranteed credit is a grant. The debt card and first payment must appear immediately after funding, with the total cost.
- **First success:** read a denial, complete the plan checklist, submit, and follow the timeline to funds day.
- **Teaching order:** the denial gate, the plan and cash flow, submission, decision and lag, disbursement and first payment.
- **Safe practice:** the beginning-farmer scenario with a small product cap keeps the first application small and the wait short.

## Usability risks

- **Claiming a denial that does not exist** - prevention: eligibility reads the recorded commercial decision and a typed claim returns `Not verified`; recovery: the card offers `Apply to the bank`.
- **Missing a plan item** - prevention: the checklist shows `4 of 5 items` with each row `Done` or `Missing`; recovery: the `Fix` link opens the exact field.
- **Expecting funds before the season ends** - prevention: lag and funds day shown before submission with a warning and `Continue`; recovery: pick a shorter-lag product or cancel while pending.
- **Trust risk: double disbursement** - prevention: one application id and one accepted offer; recovery: a second attempt links the existing debt row and receipt.

## Emotional experience and pacing

- **Before:** the sting of a bank no, then cautious hope.
- **During:** purposeful paperwork and an impatient wait, with the timeline making the wait legible.
- **After:** relief at funding, tempered by the first payment date.
- **Peak and ending:** the funds-day cash line is the peak; the debt card with the first payment is the ending.

## Juice and feedback moments

- **Plan item complete** (level 2): the checklist row turns `Done` and the count rises; reduced motion: instant row; sound: none.
- **Decision arrives** (level 2): the decision card flips with its reason; reduced motion: static card; sound: none.
- **Funds day** (level 3, milestone): the cash line and the debt row appear together; reduced motion: final state; sound: none.
- **Lag warning** (level 1): the warning holds text beside `Continue`; reduced motion: same; sound: none.

## Open questions

- Is the denial gate understood as fairness or as an obstacle to argue with?
- Which plan section is hardest for a student to fill honestly?
- Should the wait for funds be skippable in a tutorial, or is the wait the lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why the guaranteed product requires a commercial denial.
- [ ] The farm plan and cash-flow evidence are visible, editable and persisted.
- [ ] The decision and funds dates are shown before the player commits.
- [ ] Exactly one disbursement and one debt record are created.
- [ ] A forged denial claim or a duplicate application cannot mint cash.
- [ ] The AI cockpit can follow one application from denial to repayment.

## Core dependencies (out of scope)

- Product caps, eligibility, denial authority and disbursement lag are engine-owned (`credit.ts`, `finance-credit.ts`).
- The farm-plan and cash-flow evidence must be persisted state, not free text in a tool argument.
- Night disbursement must create the cash and debt posting exactly once (`finance.ts:820-900`).
- The credit product catalogue needs a read-only view the UI can compare.
- A structured `NOT_ELIGIBLE` reason with an enabling tool is needed for the eligibility card.
- An accept-offer step (or two-phase application) is a core change to the disbursement scheduling.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - lender/tax cards
- **Still open** (this report's own Gaps):
  - No `Government-backed credit` row or `Credit` section anywhere in the Money desk: the desk stops at Credit line, Borrowing base and Co-op capital (`finance-desk.tsx:538-724`). - still open
  - The denial-to-eligibility story is invisible. `get_credit_status` computes `denialOnRecord`, filings and the authoritative product (`registry/finance.ts:1141-1230`) but nothing renders it, so the gate reads as an arbitrary lock. - still open
  - The farm plan is a persisted engine object (`farm-plan.ts`) with no screen; the player cannot see, edit or complete it outside a tool form. - still open
  - The cash-flow projection is a verified accountant artifact (`finance-credit.ts:640-680`), yet nothing explains that `manage_consultation` is the path to it - the most likely "mystery upload". - still open
  - Applying is a multi-tool sequence (`request_credit`, `record_farm_plan`, `file_lender_package`, `get_credit_status`, `get_lender_status`) with no wizard, no product picker and no review step. - _likely addressed - verify_ (wave: "lender/tax cards")
  - The approval is not an offer the player accepts: `request_credit` schedules the disbursement immediately (`finance-credit.ts:537-547`), so there is no moment to read amount, rate, term and funds day before commitment. - still open
  - The lag warning is a hard refusal (`LEAD_TIME_EXCEEDS_HORIZON`, `finance-credit.ts:398-420`), not the prompt's "warn, read, Continue" - a student who applies late gets a rejection instead of a choice. - still open
  - A pending disbursement shows only as a bare `scheduled:` deadline; there is no `Pending - decision day N` or `Approved - funds day M` card. - still open
  - At funding there is no debt card with principal, rate, term, first payment or total cost; the row simply appears in the Loans table. - still open
  - No product comparison view: caps, rates, lags and requirements are engine constants with no read tool exposing them side by side (`credit.ts:99-121`). - still open
  - `explainCode` has no copy for `CREDIT_DENIED`, `DUPLICATE_CREDIT_REQUEST`, `LEAD_TIME_EXCEEDS_HORIZON`, `ADVISORY_ONLY` or `MISSING_DOCUMENT` (`language.ts:47-57`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
