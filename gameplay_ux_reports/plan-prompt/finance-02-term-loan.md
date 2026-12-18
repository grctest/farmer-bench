# Term loan - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-02-term-loan.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Money desk has a Loans table with principal, rate, payment, due day and remaining balance (`finance-desk.tsx:1791-1871`), a Collateral table with value, lien and a derived ratio gauge (`finance-desk.tsx:1874-1948`), a covenant table (`finance-desk.tsx:1950-2013`), an obligations rail with an action button (`finance-desk.tsx:1679-1747`) and a real "Refinance a loan" tool (`action-catalog.ts:1406-1412`). The receipt stays in the dialog (`action-dialog.tsx:1043-1134`). The loan fantasy does not land: there is no issue-loan offer dialog, no amortisation schedule, no principal/interest split on a payment, no named collateral chip on a loan row, no refinance old-versus-new comparison with break-even, and the rate build from prime and standing is never shown. Loan and asset ids are printed raw on the tables.

## What the prompt asks for

- Make the term loan legible: principal, rate, term, payment schedule, fees, collateral.
- Teach that pricing comes from prime plus standing, never a caller-supplied rate.
- Make collateral and the lien gate concrete: what is pledged, what cannot be sold, what happens at default.
- Show covenants and the day-306 check before they bite.
- Make refinancing understandable, including costs and guards.
- Keep every cash movement exact and reconcilable.
- Guided Farm: Finance card, "Finance this" on big purchases, Inbox notices, deadline rail, journal.
- Manual: issue, refinance, repay, inspect terms, credit dashboard, ledger, collateral list.
- AI cockpit: trace underwriting, issue, payments and refinance.
- Whole-dollar principal, select of allowed terms, asset picker with lien state, read-only rate, in-dialog receipt and deal visible before commitment.

## Current UX support

Legend: yes = end to end; partial = data or generic form present but the player step is incomplete; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Loan rows with principal, rate, payment, due day, remaining | yes | yes | no | Loans table and caption "Terms as reported" (`finance-desk.tsx:1791-1871`) |
| Amortisation schedule | no | no | no | No schedule symbol; only one row per loan |
| Payment with principal/interest split | no | partial | no | Generic `ToolReceipt` lines (`game-ui.tsx:489-578`); no split projected |
| Rate built from prime + standing, read-only | no | no | no | No rate build rendered; engine publishes `rateBps` and standing (`finance.ts:1424-1470`) |
| Collateral value, lien, ratio | yes | yes | no | Collateral table with derived lien-ratio gauge (`finance-desk.tsx:1874-1948`) |
| Pledged asset cannot be sold (visible reason) | partial | partial | no | Lien state in table (`:314-326`); `SaleGateBanner` not wired to loans (`sale-estimate.ts:183-249`) |
| Covenants and check day | yes | yes | no | Covenant table (`finance-desk.tsx:1950-2013`), Lender shelf check day (`:264-269`) |
| Refinance action | partial | partial | no | "Refinance a loan" curated (`action-catalog.ts:1406-1412`), generic form only |
| Offer dialog with total interest, fees, collateral before accept | no | partial | no | No offer symbol; `pledge_collateral` fields labelled (`action-fields.ts:973-977`) |
| Late/default consequences | partial | partial | no | Plain-language codes (`language.ts`); emergency default receipt (`finance-desk.tsx:427-472`) |
| Deadline rail | partial | partial | no | Obligations rail with amount, due day and action (`finance-desk.tsx:1679-1747`) |
| In-dialog receipt and labelled numbers | partial | partial | no | `ReceiptStage` keeps the dialog open (`action-dialog.tsx:1043-1134`) |
| No raw ids on player surfaces | no | no | no | Loan and asset ids in `font-mono` buttons/rows (`finance-desk.tsx:1833-1839`, `:1907-1912`) |
| AI replay of underwriting and payments | no | no | partial | `refinance_loan` falls to `other` (`decision-trace.ts:94-103`) |
| 360 px table alternative | partial | partial | no | Tables use `overflow-auto`, not stacked labelled rows (`finance-desk.tsx:1795`, `:1880`) |

## Gaps

- **No offer dialog.** There is no "Finance this" step on a big purchase and no curated issue-loan action; `refinance_loan` is the only loan-specific curated tool (`action-catalog.ts:1406-1412`). A student cannot see total interest, APR, fees and collateral required before committing.
- **No amortisation.** The Loans table is one row per loan (`finance-desk.tsx:1827-1865`), so a student cannot find "Payment 4 of 36 — $820 ($610 interest, $210 principal)" or verify interest paid.
- **The rate build is missing.** `get_credit_status` publishes `rateBps`, `primePct` and standing factors (`finance.ts:1424-1470`), but no frontend file renders those keys. The loan table shows a bare `ratePct` (`finance-desk.tsx:1847-1851`) with no source.
- **Collateral is a table, not a gate.** The Collateral panel shows value, lien and a derived ratio (`finance-desk.tsx:1902-1940`), but there is no "cannot sell until released" label on an asset's sale screen; `grainSaleGate` has no lien block (`sale-estimate.ts:189-249`).
- **Refinance has no comparison.** The generic `ActionDialog` preview reports changed sections and a state digest (`action-dialog.tsx:530-549`), not old vs new payment, fees or break-even month.
- **Covenant status is guessed.** `covenantStatus` derives pass/watch/breach from regex direction hints (`finance-plan.ts:271-319`), and the table caption admits it (`finance-desk.tsx:1956-1959`).
- **Raw ids and tool names.** Loan and asset ids are `font-mono` (`finance-desk.tsx:1833-1839`, `:1907-1912`), enabling tools are printed in obligations (`:1722-1727`) and `entry.tool` is raw in the journal (`journal-panel.tsx:533`).
- **No AI underwriting domain.** `refinance_loan` and related tools fall to `other` (`decision-trace.ts:94-103`).

## Proposed UX

- **Term loan card (extend `FinanceDesk`, no new desk):** balance, rate with its build (`prime + spread × standing`), monthly payment, next due date, payoff date, collateral chip and covenant status. Reuse the existing Loans table as the detail view.
- **Offer dialog (reuse `ActionDialog`):** principal whole-dollar field bounded by the lender's min/max, a select of allowed month counts defaulting to the shortest schedule that fits the payment, an asset picker showing value and lien state (`EntityPicker`, `game-ui.tsx:1071-1131`), and a read-only rate. The Review step restates principal, APR, monthly payment, total interest, fees and collateral before `Accept`.
- **Amortisation table:** payment number, date, payment, interest, principal and remaining balance, right-aligned and tabular, with a caption and a 360 px stacked-row alternative (`finance-desk.tsx:1796-1824` is the base table). Keep the dialog open on acceptance with the first payment line and a link to the table (`action-dialog.tsx:1043-1134`).
- **Collateral panel:** each pledged asset with value, lien state and "cannot sell until released"; the block on a sale names the loan and offers "Pay it down or substitute collateral" (reuse `SaleGateBanner`, `sale-gate-banner.tsx:48-141`).
- **Payment receipt:** `Payment 4 of 36 — $820 ($610 interest, $210 principal)` posted once; add a labelled principal/interest split to `receiptLinesFromDetails` (`settlement-preview.ts:37-49`).
- **Refinance sheet:** old vs new schedule, fees and break-even month; the duplicate-loan guard is stated in the sheet with a clean path.
- **Modes:** Guided Farm gets the offer and an annotated first payment; Manual gets a dense amortisation table; AI cockpit gets an underwriting timeline with `AI`/`Human` labels (`PlayScreen.tsx:485`).
- **Never:** a typed rate, a raw loan/asset id as the only name, or a loan accepted from a bare button.

## Data and server needs

- Publish a term-loan slice with principal, rate build, term, APR, total interest, monthly payment, fees, collateral, next due date, payoff date and covenant status. The engine already has `rateBps`/`primePct` (`finance.ts:1424-1470`); `FinanceView` currently carries only four amounts (`protocol.ts:1135-1140`).
- Publish an amortisation schedule as structured rows so the UI does not recompute it.
- Publish a payment's principal/interest split and a structured lien block with the loan name and release path.
- Publish refinance old-vs-new terms, fees, break-even month and the duplicate guard result in a dry-run envelope.
- Surface engine covenant status instead of the client heuristic (`finance-plan.ts:271-319`).
- Add a `credit`/`loan` domain to `domainOfTool` (`decision-trace.ts:94-103`) and a typed underwriting section to the run report.
- Privacy: game lenders only; the turn context is bounded to 40 rows / 64 keys (`observation.ts:301-303`).

## Accessibility

- Keyboard: offer dialog, payment table navigation, collateral picker and refinance reachable in order; focus returns to the loan row on close.
- Numbers right-aligned, tabular, with thousands separators; covenant status icon + word (`sale-gate-banner.tsx:23-38`). Money fields show a money line (`schema-form.tsx:464-466`).
- Charts have tables; tables have captions (`finance-desk.tsx:1797-1800`).
- Reduced motion on gauges; sound opt-in.
- 360 px: amortisation becomes stacked labelled rows with its caption preserved; no horizontal overflow, 44 px controls, axe serious/critical clean.
- Accessible names match visible content — the loan is named by asset and lender, with the id in a details disclosure (`tool-labels.ts:71-86`).

## Player mental model and learnability

- **Prerequisites:** a loan is borrowed money repaid with interest and big assets can be pledged.
- **Likely misconception:** the rate is negotiable by typing it. Pricing comes from prime plus standing; every rate field must be read-only with the build shown.
- **First success:** inspect an offer, accept it, make one payment and find that payment in the amortisation table and ledger.
- **Teaching order:** offer and numbers → acceptance and cash → amortisation table → covenants and collateral → refinance.
- **Safe practice:** a small starter loan against a low-value asset so the first payment and covenant check pass without stress; the dry-run confirms before commitment.

## Usability risks

- **Selling a pledged asset** - prevention: collateral panel and sale screen show the lien and "cannot sell until released"; recovery: the block names the loan and offers "Pay it down or substitute collateral".
- **Missing a covenant until the check day** - prevention: engine status, current value and days to day 306 with an early Inbox notice; recovery: the breach card lists the gap and cure options.
- **Trust risk: monthly payment read as total cost** - prevention: offer shows total interest and APR beside the payment (`finance-desk.tsx:1847-1856` shows only the payment); recovery: the amortisation table totals interest paid.
- **Disabled option with an invisible reason** - prevention: `Accept offer` says why beside it (insufficient collateral, covenant hold, run horizon) rather than only in `title` (`finance-desk.tsx:1762`); recovery: the reason links to the collateral picker or a smaller principal.
- **Refinancing into a duplicate/fee-heavy path** - prevention: old vs new schedules with fees and break-even; recovery: the guard refuses a duplicate record and shows posted fees.
- **Estimated APR read as settled** - prevention: label the lender's quoted APR and list fees separately; recovery: amortisation and ledger are the settled source.

## Emotional experience and pacing

- **Before:** ambition mixed with weight ("this is a long commitment").
- **During:** responsible routine at each payment, with a check when a covenant nears.
- **After:** pride at a lower balance or a clean refinance; clarity at a breach.
- **Peak and ending:** the payoff month is the peak; the interest-paid total and standing are the ending.

## Juice and feedback moments

- **Loan accepted** (level 2): cash credits and the loan card appears with its schedule; reduced motion: instant card; sound: stamp, opt-in.
- **Payment posted** (level 2): balance and amortisation row update together; reduced motion: instant update; sound: none.
- **Covenant status change** (level 1): tracker flips to Watch or Breach with text and icon; reduced motion: same; sound: none.
- **Payoff** (level 3): balance reaches zero and lien badges clear; reduced motion: final state; sound: none.

## Open questions

- Do students learn the amortisation split better from the table or from one annotated payment?
- Is the day-306 covenant check far enough ahead to feel fair?
- Should refinance be taught before or after the first payoff?

## Acceptance criteria

- [ ] A student can take a loan, see the schedule and make a payment without JSON or a tool name.
- [ ] Rate and terms are read-only and derived from lender state; no rate field exists.
- [ ] Collateral and the lien gate are visible before and after, and a pledged asset is blocked with a reason.
- [ ] Covenants and the check day are visible ahead of time; status comes from the engine.
- [ ] The amortisation table reconciles to the ledger; refinancing shows fees and break-even.
- [ ] Late/default consequences are explained and remembered; every cash movement posts once.
- [ ] No raw tool name, JSON or loan/asset id appears on the offer, card or amortisation surface.
- [ ] Whole dollars, allowed month counts, read-only rate, `$`/`%`/months units.
- [ ] The offer shows total interest, APR and collateral before acceptance, and a payment ends in a receipt matching the amortisation row.
- [ ] The AI cockpit can replay underwriting and payments; at 360 px no overflow, axe serious/critical clean.
- [ ] A test names the pledged-asset sale block and the refinance duplicate guard.

## Core dependencies (out of scope)

- Underwriting, interest accrual and covenant evaluation live in the engine (`finance.ts:1424-1470`).
- Refinancing may bypass duplicate-id protection and compound a fee; that is a core guard. The UI must show actual posted fees.
- Collateral valuation is engine-side; the UI shows the value it receives.
- An engine-provided amortisation schedule and a dry-run offer/refinance comparison are dependencies; the current preview only yields changed sections (`action-dialog.tsx:530-549`).
