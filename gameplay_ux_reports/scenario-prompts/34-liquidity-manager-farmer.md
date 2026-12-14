# Liquidity management - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/34-liquidity-manager-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Finance desk already has a cash/debt/NAV header, credit-line and borrowing-base panels, an obligations list, a finance calendar, loans, collateral, covenants, policies and NAV buckets, and the Settlement desk has a liquidation-priority view; but there is no projection drawer, no credit-request or repayment flow with a covenant preview, no covenant remedy or lender-package surface, and no solvency verdict in the recap.

## What the prompt asks for

- Read the position every round: cash, debt, NAV in both bases, the payable wall, credit rating, borrowing headroom and covenants at a glance.
- Project honestly: a cash outlook from known payables that says plainly it excludes receivables and scheduled income.
- Borrow deliberately: operating line, term products and emergency micro credit within caps, with state-derived rates and terms - never a caller-supplied rate.
- Service faithfully: repay, refinance, and see interest, installments and period charges reconcile once.
- Keep covenants green: file lender packages, pledge and release collateral, watch headroom, act before a test fails.
- Follow alerts: every warning leads to its exact next tool, and no cash warning is truncated away.
- Prove solvency: a season recap that says whether disciplined borrowing kept the farm solvent and profitable.
- Screens: Cash room header, payable wall, projection drawer, credit card stack, covenant board, collateral shelf, alerts inbox, season recap.
- Never hide: that a projection excludes receivables, that a rate is state-derived, or that a breach has a remedy with a cost.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cash room header: cash, debt, NAV, line, rating, covenant light, next payable | partial | partial | partial | `finance-desk.tsx:476-490` chips cash/debt/NAV/operating line/nearest deadline; `view-model.ts:287-289` HUD line; no rating chip or basis toggle |
| Payable wall grouped by week with funding source and pay action | partial | partial | partial | `finance-desk.tsx:1020-1043` obligations from `context.deadlines`; no week grouping, funding source or inline pay |
| Projection drawer labeled payables-only | no | partial | partial | `project_cash_flow` returns basis, `receivablesModeled:false`, shortfall and critical (`finance.ts:1076-1140`); no drawer renders it |
| Credit card stack per product with limit, drawn, rate, payment, headroom, verbs | partial | partial | partial | `finance-desk.tsx:538-579` credit line, `:581-675` borrowing base; `creditLine` (`finance-plan.ts:212-237`); no rate, payment or per-product cards |
| Borrow, repay, refinance and emergency micro within caps | partial | yes | partial | Engine tools `finance.ts:358` borrow, `:476` repay, `:618` refinance; the guided catalog has only `pledge` (`action-catalog.ts:928-934`) |
| File a lender package | partial | yes | partial | `file_lender_package` (`finance-credit.ts:599`); no package panel or missing-document list |
| Pledge or release collateral | partial | yes | partial | `pledge` guided action (`action-catalog.ts:928-934`); `finance-desk.tsx:1172-1247` collateral panel; lien status in borrowing base (`:652-674`) |
| Covenant board: threshold, current, headroom, status, check day, remedy | partial | partial | partial | `finance-desk.tsx:1248-1313`; `covenantRows` (`finance-plan.ts:320-357`); no package documents and no remedy action |
| Alerts inbox with severity, exact tool and resolve | partial | partial | partial | `journal-panel.tsx:346-363` alerts tab; `outcome-banner.tsx:221-230` enabling tool; `suggestions.ts:291-305` alert-to-tool |
| Season recap with solvency verdict and bankruptcy classification | no | no | partial | `season-recap.ts:139-163` money rows only; `settlement-desk.tsx:600-700` priority, recovery and discharge exist only at insolvency |
| NAV breakdown with both bases | partial | partial | partial | `finance-desk.tsx:773-807` asset/liability buckets and residual; `navBreakdown` (`finance-plan.ts:441-479`); one basis, no toggle |
| Finance calendar of payments, policy expiry and capital calls | yes | yes | partial | `finance-desk.tsx:1073-1087`; `financeCalendar` (`finance-plan.ts:689-803`) |

Legend: yes = directly supported by a player-facing surface; partial = the data or a fragment exists but the surface is incomplete; no = absent.

## Gaps

- No projection drawer, though `project_cash_flow` already returns the honest basis, the "receivables not modeled" flag, a shortfall and a critical flag (`finance.ts:1076-1140`). The player must open a raw tool form to see it.
- No per-product credit cards: the desk shows one aggregate line and a borrowing base (`finance-desk.tsx:538-675`), with no rate, next payment, or Request/Repay verb on a card.
- Borrow, repay, refinance and emergency credit are uncovered specialist tools (`action-catalog.ts:1249-1264`); the guided path never teaches them and never previews the covenant effect.
- The covenant panel lists threshold, actual, status and days left (`finance-plan.ts:320-357`) but not the package documents, the last check result or the remedy and its cost.
- No rating chip even though the lender projection exists as an untyped `lender` slice (`protocol.ts:931-962`).
- NAV is one number with a bucket breakdown; there is no basis toggle that says what each basis includes.
- Obligations are a flat scroll of deadlines (`finance-desk.tsx:1020-1043`); a high-severity item can scroll out of the `max-h-56` list, and there is no week total or funding source.
- Alerts are generic journal rows; a finance alert does not route to the exact finance tool or show its resolve action in place.
- The season recap reports cash, debt and NAV (`season-recap.ts:139-163`) but no solvency verdict, no covenants hit or missed, and no bankruptcy classification unless an insolvency event exists.

## Proposed UX

- **Cash room header:** a large cash number, debt, NAV with a basis toggle (book / forced-sale), a line drawn/limit bar, a rating chip, a covenant light and the next payable chip. Every figure is labeled settled and tabular.
- **Payable wall:** horizon-sorted rows for rent, payroll, tax, premium, interest and installments, each with amount, date, funding source and a Pay verb; grouped by week with a week total and a "funded / short" chip.
- **Projection drawer:** a simple table of payables by date against cash, the shortfall band highlighted, and the explicit note "This projection lists known payables only; receivables and scheduled income are not included." A link opens the historical cash-flow report beside it.
- **Credit card stack:** one card per product - operating line, term loan, emergency micro - with limit, drawn, rate, next payment, headroom and Request/Repay verbs.
- **Credit dialog:** amount, the state-derived rate and fees (read-only, with "set by the lender from your position"), cash in, debt after, monthly payment, covenant effect and headroom after; confirm is a second, deliberate step.
- **Covenant board:** each covenant with threshold, current value, headroom, status (clear, watch, breach), last check, the package documents it needs, and a remedy action with its cost.
- **Collateral shelf:** each asset with pledged value, lien holder and a release action; a blocked sale names the loan and links here.
- **Alerts inbox:** severity, the exact tool it points to and a resolve action; nothing truncates a high-severity cash warning.
- **Season recap card:** cash, debt, NAV both bases, interest and fees paid, covenants hit or missed, and a plain solvency verdict with the bankruptcy classification if reached.
- **Primary flow:** Cash room -> payable wall -> projection -> draw or repay -> covenant board -> recap.

## Data and server needs

- Type the `lender` slice (`protocol.ts:931-962`) as a `LenderDeskView` with rating, covenant package status, borrowing base and product rows rather than `unknown`.
- Project `project_cash_flow` into a drawer payload or a dedicated route: basis, receivables-modeled flag, obligations, projected balance, shortfall and critical.
- Publish per-product credit terms (limit, drawn, rate, payment, headroom) and the covenant effect of a draw from the same engine values the borrow tool validates.
- Add NAV basis variants to `FinanceView` (`protocol.ts:621-627`) or the finance desk projection so the toggle is engine-labeled, not a UI guess.
- Add guided verbs in `action-catalog.ts` for `borrow_operating_line`, `repay_operating_line`, `refinance_loan`, `file_lender_package` and the emergency product.
- Extend `season-recap.ts` with a solvency verdict sourced from the settlement engine rather than recomputed in the client.
- Keep `redactSeeds`; loan, covenant and counterparty ids must survive redaction.

## Accessibility

- Keyboard path: Finance desk -> payable row or credit card -> dialog -> Review -> confirm; `useFocusTrap` covers the action dialog (`action-dialog.tsx:64`).
- No colour-only covenant or cash status: light, icon and word, e.g. "Watch - 92% of threshold".
- Money is tabular with a currency unit and cents where appropriate; dates are written out with relative days.
- Charts (cash over time, NAV buckets) have text summaries and table toggles.
- Reduced motion turns off counters and warning pulses; values appear final.
- Explain "principal", "interest", "collateral", "covenant" and "NAV" on first use; collateral, covenant and NAV already exist in `glossary.ts:224-267`, while principal and interest need entries.

## Player mental model and learnability

- **Prerequisites:** a loan has a principal, a rate and a due date; cash on hand is not wealth; obligations arrive on dates.
- **Likely misconception:** that cash equals profit, or that a bigger line is free money. The header must put cash, debt and NAV side by side, and every draw preview must show debt after.
- **First success:** paying one payable and watching the wall row clear and the week total drop.
- **Teaching order:** payables -> projection -> operating line -> interest -> term credit -> covenant -> collateral.
- **Safe practice:** practice mode; every borrow, repay and refinance is previewed with cash, debt and covenant effect; nothing submits without a second confirm.

## Usability risks

- **The projection is trusted as a full forecast** - prevention: the drawer states payables-only and lists what is not included; recovery: the historical cash-flow report sits beside it for comparison.
- **NAV is assumed to equal cash or resale value** - prevention: the basis toggle labels what each basis includes and cash stays a separate line; recovery: the bucket breakdown reconciles to NAV.
- **A lien block looks like a bug** - prevention: the blocked card names the loan and the release tool; recovery: the link opens the collateral release action.
- **Trust risk: a pending disbursement is counted as cash** - prevention: pending credit sits in its own "coming" lane; recovery: the cash balance updates only when the posting lands.

## Emotional experience and pacing

- **Before:** alertness - the farm is a business and the week has a shape.
- **During:** steady care while reading a covenant or comparing a draw with a repayment; one spike of tension at a breach warning.
- **After:** relief when the wall clears; resolve when a month is tight but survived.
- **Peak and ending:** surviving a tight window without a breach is the peak; the season's solvency verdict is the ending. Remove panic: every alert has a next action and a number.

## Juice and feedback moments

- **Payment posts** (level 2): the cash and debt rows settle together and the wall row folds away; reduced motion: final values; sound: one soft ledger click, opt-in.
- **Covenant warning** (level 2): the covenant light turns watch with the headroom number and the cure action; reduced motion: static light; sound: one low note, opt-in.
- **Loan closes** (level 3): the collateral chip releases and the debt bar empties to zero; reduced motion: static final state; sound: quiet completion, opt-in.
- **Tight window survived** (level 3): the week total clears and the recap marks the window green; reduced motion: static mark; sound: a quiet exhale, opt-in.

## Open questions

- How much accounting does a student need before the covenant board is meaningful?
- Should the desk lead with cash flow or with NAV for a first-time player?
- Is emergency micro credit a lesson or a crutch?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The projection is labeled payables-only and lists what it does not model.
- [ ] A credit preview shows rate, fees, cash in, debt after and covenant effect from engine values.
- [ ] Every payable row shows its date and funding source, and no high-severity alert is truncated.
- [ ] Covenant status shows threshold, current value, headroom and the next remedy.
- [ ] A lien block names the loan and offers the release path.
- [ ] Cash and debt reconcile to the ledger after every borrowing or repayment.
- [ ] The recap states solvency and the bankruptcy classification if reached, with both NAV bases.

## Core dependencies (out of scope)

- Underwriting, credit products, rates, caps, denial reasons, disbursement timing and interest accrual are engine authority.
- Covenant thresholds, tests, remedies, borrowing base, collateral eligibility and lien enforcement are engine rules.
- The Night finance order, payable items, overdraft distress and bankruptcy classification are engine authority.
- Ledger postings, NAV computation and invariant checks are engine state the UI reads.
- Any value the engine does not publish (for example a lender's private approval odds) keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - No projection drawer, though `project_cash_flow` already returns the honest basis, the "receivables not modeled" flag, a shortfall and a critical flag (`finance.ts:1076-1140`). The player must open a raw tool form to see it.
  - No per-product credit cards: the desk shows one aggregate line and a borrowing base (`finance-desk.tsx:538-675`), with no rate, next payment, or Request/Repay verb on a card.
  - Borrow, repay, refinance and emergency credit are uncovered specialist tools (`action-catalog.ts:1249-1264`); the guided path never teaches them and never previews the covenant effect.
  - The covenant panel lists threshold, actual, status and days left (`finance-plan.ts:320-357`) but not the package documents, the last check result or the remedy and its cost.
  - No rating chip even though the lender projection exists as an untyped `lender` slice (`protocol.ts:931-962`).
  - NAV is one number with a bucket breakdown; there is no basis toggle that says what each basis includes.
  - Obligations are a flat scroll of deadlines (`finance-desk.tsx:1020-1043`); a high-severity item can scroll out of the `max-h-56` list, and there is no week total or funding source.
  - Alerts are generic journal rows; a finance alert does not route to the exact finance tool or show its resolve action in place.
  - The season recap reports cash, debt and NAV (`season-recap.ts:139-163`) but no solvency verdict, no covenants hit or missed, and no bankruptcy classification unless an insolvency event exists.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
