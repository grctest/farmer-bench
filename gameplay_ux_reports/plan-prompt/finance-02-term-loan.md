# Term loan - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-02-term-loan.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - term loans appear in a loans table with principal, rate, payment, due day and remaining balance, and collateral, covenants and refinance exist as panels and tools, but there is no offer dialog, no amortisation table, no "Finance this" path on a big purchase and no refinance comparison, so the long commitment is never presented as a commitment.

## What the prompt asks for

- The term loan legible: principal, rate, term, payment schedule, fees, collateral.
- Pricing from prime plus standing, never a caller-supplied rate.
- Collateral and the lien gate concrete: what is pledged, what cannot be sold, what happens at default.
- Covenants and the day-306 check visible before they bite.
- Refinancing understandable, including costs and guards.
- Every cash movement exact and reconcilable.
- A term loan card: balance, rate, monthly payment, next due, payoff date, collateral chip, covenant status.
- An amortisation table: payment number, date, payment, interest, principal, remaining; scrollable and exportable as a plain table.
- An offer dialog: principal, rate, APR, term, total interest, monthly payment, fees, collateral required, compare-with-line hint.
- A collateral panel with each pledged asset, its value, lien state and "cannot sell until released".
- A covenant tracker, reputation panel, and refinance dialog (old vs new schedule, fees, break-even month).
- Guided Farm: Finance card "Term loan"; Shop financing option "Finance this"; Inbox notices; deadline rail; journal.
- Manual: issue, refinance, repay and inspect tools; credit dashboard; ledger; collateral list.
- AI cockpit: trace of underwriting, issue, payments and refinance.
- Feedback: full schedule preview and total interest before; "Payment 4 of 36 - $820 ($610 interest, $210 principal)" after; covenant, lien, late and default messages.
- Tutorial chain: inspect an offer → accept → make one payment → read the amortisation.
- Accessibility: keyboard offer dialog and table navigation, right-aligned tabular numbers, icon+text status, charts have tables, reduced motion, table captions.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Term loan card with balance, rate, payment, due day | partial | partial | no | Loans table (`finance-desk.tsx:1089-1169`) and selected-record detail (`finance-desk.tsx:310-344`) show principal, rate, payment, due day and remaining; no payoff date or collateral chip |
| Amortisation table | no | no | no | Only current terms are shown; no per-payment schedule exists in the UI or the protocol |
| Offer dialog with APR, total interest, fees, collateral | no | no | no | `request_credit` opens the generic form (`registry/finance-credit.ts:173`); no offer preview, APR or total interest is projected |
| Rate read-only from prime + standing | no | no | no | Rate is engine-built (`credit.ts:769-783`); the UI shows whatever rate the record carries but not its build or the read-only rule |
| "Finance this" on a big purchase | no | partial | no | `buy_machine` accepts `financed` (`registry/machinery.ts:848-930`), but the shop has one equipment button (`shop-dialog.tsx:124-133`) and no financing option |
| Collateral panel with lien state | yes | yes | no | Collateral table with value, lien and ratio (`finance-desk.tsx:1172-1246`); borrowing base with lien status (`finance-desk.tsx:581-674`) |
| "Cannot sell until released" on the asset | no | partial | no | The lien block is an engine sale refusal; no asset screen carries the label |
| Covenant tracker with check day | partial | partial | no | Covenants table (`finance-desk.tsx:1248-1311`); check day appears only if the record carries it, and `nextCovenantCheckDay` is not projected |
| Refinance comparison | no | partial | no | `refinance_loan` is a quick action (`registry/finance.ts:618-742`) that capitalises the fee and steps the rate up, with no old-vs-new or break-even dialog |
| Duplicate-refinance guard explained | no | no | no | The guard refuses `ALREADY_REFINANCED` (`registry/finance.ts:632-656`); the refusal text is not surfaced as a plan |
| Late/default consequences | no | no | no | Engine default is tracked (`finance.defaultedLoanId`, cited in `registry/finance.ts:627-630`); no card explains the late fee, standing hit or call |
| Ledger reconciliation | no | partial | no | Selected-record receipt and NAV breakdown (`finance-desk.tsx:960-1018`, `773-806`); no payment-schedule reconciliation |
| AI trace of underwriting, issue, payments, refinance | no | no | no | Trace groups tool calls by round and domain (`decision-trace.ts:166-241`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- No amortisation table anywhere: the loans table is a snapshot (`finance-desk.tsx:1089-1169`), so the interest/principal split, the remaining schedule and the total interest cannot be read.
- No offer dialog: `request_credit` is a form with product and amount (`registry/finance-credit.ts:173-260`); APR, term, total interest, fees and collateral required are not previewed before the request is filed.
- The rate build and standing are invisible; prime is an engine constant (`credit.ts:783`) and reputation is skipped from records (`sessions/records.ts:17-27`).
- There is no "Finance this" option at the moment of a big purchase; `financed` is a hidden argument of `buy_machine` (`registry/machinery.ts:848-930`).
- The collateral table does not say "cannot sell until released" on the asset itself; the constraint lives only in the engine's sale refusal.
- Covenant check day and cure window are not reliably shown; published thresholds are `lender.ts:89-98` and the cure window is 7 days (`lender.ts:98-102`).
- Refinance is a one-click tool with a hidden fee and rate step-up (`registry/finance.ts:656-700`); the player cannot compare schedules or see a break-even month before committing.
- Late payment and default have no UI story: the `defaultedLoanId` state exists but no card explains the fee, standing hit or lender call.
- Payoff date and total interest paid are absent from the loan detail.

## Proposed UX

- **Term loan card** in the Money desk: balance, rate, monthly payment, next due date, payoff date, collateral chip and covenant chip, each labelled with its source.
- **Offer dialog** before `request_credit`: principal, rate, APR, term, total interest, monthly payment, fees, required collateral and a `Compare with the operating line` hint. Rates are read-only, with the build shown: `Prime 8.0% + spread × standing`.
- **Amortisation table** in the loan detail: payment number, date, payment, interest, principal, remaining; keyboard-navigable, right-aligned, with `Export as table` and a totals row for interest paid.
- **Collateral panel**: each pledged asset with value, lien amount, lien state and `Cannot sell until released`; the asset's own screen repeats the label and offers `Pay down` or `Substitute collateral`.
- **"Finance this"** on the machine purchase form: `Cash $8,500 · Finance $8,500 at 9.2% · 36 monthly payments of $271`, with the down-payment and total interest spelled out.
- **Refinance dialog**: old versus new schedule side by side, the capitalised fee, the rate step-up and the break-even month; the duplicate guard is explained in the dialog, not only on refusal.
- **Late/default card**: `Payment 2 days late - $X fee and a standing hit`, or `Default recorded - the lender may call the loan`, with a pay-now action.
- **Primary flow:** consider a purchase → read the offer and total interest → accept → make one payment → open the amortisation and find that payment → see the lien on the collateral asset.
- **Mode labels:** an accountant summary reads `Human + advisor`; accepting and paying read `Human`; the cockpit replay reads `AI`.

## Data and server needs

- Project term loans into a typed view (`TermLoanView`) with balance, rate, payment, due date, payoff date, amortisation rows, fees, collateral ids and covenant status; `FinanceView` has only four figures today (`protocol.ts:629-634`).
- Add an offer/preview response for `request_credit` with the rate build, APR, total interest and required collateral (`registry/finance-credit.ts:173-260`).
- Surface the rate build inputs (prime, spread, standing tier/multiplier, `credit.ts:769-783`) and stop skipping `reputation` (`sessions/records.ts:17-27`).
- Project the lender covenant set with thresholds and `nextCovenantCheckDay` (`lender.ts:89-98`, `observe.ts:3313`).
- Return the refinance comparison and the actual posted fee from a dry run; the finance domain is dry-runnable (`registry.ts:218-230`) and `refinance_loan` already reports the new balance and due date (`registry/finance.ts:728-740`).
- Carry default and late-payment state (`finance.defaultedLoanId`) into the session context so the card can explain it.

## Accessibility

- Keyboard: offer dialog, amortisation table rows, refinance comparison; table navigation with headers announced.
- Numbers right-aligned and tabular; currency with commas and units ($, %, months, days).
- Covenant status icon plus text; charts (if any) have table equivalents.
- Reduced motion: the payoff and payment updates settle instantly.
- Table captions name the loan and the period; the export is plain text.

## Player mental model and learnability

- **Prerequisites:** the student knows a loan is borrowed money repaid with interest and that big assets can be pledged.
- **Likely misconception:** the monthly payment is the total cost, or the rate is negotiable by typing it. The offer must show total interest and APR, and every rate field is read-only with its build shown.
- **First success:** inspect an offer, accept it, make one payment and find that payment in the amortisation table and the ledger.
- **Teaching order:** the offer and its numbers → acceptance and cash → the amortisation split → collateral and covenants → refinance.
- **Safe practice:** a small starter loan against a low-value asset lets the first payment and the first covenant check pass without stress.

## Usability risks

- **Selling a pledged asset** - prevention: the collateral panel and the asset screen show the lien and "cannot sell until released"; recovery: the block names the loan and offers pay-down or substitution.
- **Missing a covenant until day 306** - prevention: the tracker shows threshold, value and days left, with an early inbox notice; recovery: the breach card lists the gap and cure options.
- **Reading the monthly payment as the total cost** - prevention: the offer shows total interest and APR beside the payment; recovery: the amortisation totals interest paid.
- **Refinancing into a duplicate or fee-heavy path** - prevention: the dialog compares schedules, fee and break-even; recovery: the guard refuses a duplicate and shows the actual posted fee.

## Emotional experience and pacing

- **Before:** ambition mixed with weight ("this is a long commitment").
- **During:** responsible routine at each payment, with a check when a covenant nears.
- **After:** pride at a lower balance or a clean refinance; clarity at a breach.
- **Peak and ending:** the payoff month is the peak; the interest-paid total and standing are the ending. Remove the feeling that a payment is an anonymous line.

## Juice and feedback moments

- **Loan accepted** (level 2): cash credits and the loan card appears with its schedule; reduced motion: instant card; sound: stamp, opt-in.
- **Payment posted** (level 2): the balance and the amortisation row update together; reduced motion: instant update; sound: none.
- **Covenant status change** (level 1, decision surface): the tracker flips to watch or breach with text and icon; reduced motion: same; sound: none.
- **Payoff** (level 3, milestone): the balance reaches zero and the lien badges clear; reduced motion: final state; sound: none.

## Open questions

- Do students learn the amortisation split better from the table or from one annotated payment?
- Is the day-306 covenant check far enough ahead to feel fair?
- Should refinance be taught before or after the first payoff?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can take a loan, see the schedule and make a payment without JSON.
- [ ] Rate and terms are read-only and derived from lender state.
- [ ] Collateral and the lien gate are visible before and after.
- [ ] Covenants and the check day are visible ahead of time.
- [ ] The amortisation table reconciles to the ledger.
- [ ] Refinancing shows fees and break-even.
- [ ] Late and default consequences are explained and remembered.

## Core dependencies (out of scope)

- Underwriting, interest accrual and covenant evaluation live in the engine.
- Refinance duplicate-id protection is a core guard (`registry/finance.ts:632-656`); the UI shows the outcome.
- Collateral valuation is engine-side.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - lender/tax cards
- **Still open** (this report's own Gaps):
  - No amortisation table anywhere: the loans table is a snapshot (`finance-desk.tsx:1089-1169`), so the interest/principal split, the remaining schedule and the total interest cannot be read. - still open
  - No offer dialog: `request_credit` is a form with product and amount (`registry/finance-credit.ts:173-260`); APR, term, total interest, fees and collateral required are not previewed before the request is filed. - still open
  - The rate build and standing are invisible; prime is an engine constant (`credit.ts:783`) and reputation is skipped from records (`sessions/records.ts:17-27`). - still open
  - There is no "Finance this" option at the moment of a big purchase; `financed` is a hidden argument of `buy_machine` (`registry/machinery.ts:848-930`). - still open
  - The collateral table does not say "cannot sell until released" on the asset itself; the constraint lives only in the engine's sale refusal. - still open
  - Covenant check day and cure window are not reliably shown; published thresholds are `lender.ts:89-98` and the cure window is 7 days (`lender.ts:98-102`). - _likely addressed - verify_ (wave: "lender/tax cards")
  - Refinance is a one-click tool with a hidden fee and rate step-up (`registry/finance.ts:656-700`); the player cannot compare schedules or see a break-even month before committing. - still open
  - Late payment and default have no UI story: the `defaultedLoanId` state exists but no card explains the fee, standing hit or lender call. - _likely addressed - verify_ (wave: "lender/tax cards")
  - Payoff date and total interest paid are absent from the loan detail. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
