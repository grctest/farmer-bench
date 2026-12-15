# Liquidity manager - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/34-liquidity-manager-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Money desk already shows cash, debt, NAV, the operating line, borrowing base, emergency credit, collateral, covenants and obligations, but the cash projection, the covenant headroom, the in-dialog rate/fee/covenant preview and the season solvency verdict the prompt builds around are missing or unpublished.

## What the prompt asks for

- **Read the position every round:** cash, debt, NAV in both bases, the payable wall, rating, headroom and covenants in one glance.
- **Project honestly:** a payables-only cash outlook that says what it does not model.
- **Borrow deliberately:** operating line, term products and emergency micro within caps, with state-derived rates.
- **Service faithfully:** repay, refinance, and reconcile interest, installments and period charges once.
- **Keep covenants green:** file packages, pledge and release collateral, watch headroom, act before a test fails.
- **Follow the alerts:** every warning leads to its exact next tool; no cash warning is truncated away.
- **Prove solvency:** a season recap and a second tight-window cycle.
- A Cash room header, payable wall, credit cards, covenant board, collateral shelf, alerts inbox, in-dialog receipts and deal previews.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Position header (cash, debt, NAV, line, deadlines) | yes | partial | no | Header chips at `finance-desk.tsx:981`, rendered `:997`; desk KPIs at `office-dialog.tsx:303` |
| NAV in both bases | partial | partial | no | NAV breakdown `finance-desk.tsx:1297`; `navBreakdown` at `finance-plan.ts:441` |
| Payable wall | partial | partial | no | Obligations list `finance-desk.tsx:1544`; `obligationRows` at `finance-plan.ts:965` |
| Cash projection (payables-only) | no | partial | no | Engine tool `project_cash_flow` at `finance.ts:1189` has no catalog entry; nothing renders it |
| Credit card stack / headroom | partial | yes | no | Credit line `finance-desk.tsx:1043`; borrowing base `:1105`; `creditLine` at `finance-plan.ts:212` |
| State-derived rate shown read-only | partial | partial | no | Loan rows carry rate (`finance-plan.ts:176`); the draw form's rate is engine text, not an editable field |
| Emergency micro credit | yes | yes | no | `finance-desk.tsx:1097`; `EmergencyCreditCard` at `:413`; `emergencyCredit` at `finance-plan.ts:874` |
| Covenant board with headroom | partial | partial | no | Covenants table `finance-desk.tsx:1815`; `covenantRows` at `finance-plan.ts:320`; headroom is `Not published` at `office-dialog.tsx:335` |
| Collateral shelf with release | partial | yes | no | Collateral table `finance-desk.tsx:1739`; release-lien actions in `action-catalog.ts:1375` |
| Alerts inbox with next tool | partial | partial | no | Obligation severity badges `finance-desk.tsx:1559`; no inbox panel with a resolve action |
| Borrow/repay preview and receipt | partial | partial | no | Generic preview/receipt `action-dialog.tsx:422`, `:883`; settlement ticket `settlement-preview.ts:175` |
| Season solvency recap | no | no | no | `settlementRecap` at `settlement-plan.ts:411` exists but is not a season verdict; no tight-window mark |
| Empty state ("No credit yet...") | partial | no | no | Generic empties per panel; no credit onboarding state |

Legend: **Guided Farm** = the `/game` Office desks and action dialogs; **Manual** = the `/play` tool browser; **AI cockpit** = the `/ai` run view and its linked transcripts. yes = present and specific; partial = a related surface exists but a prompt requirement is missing; no = absent in the current source.

## Gaps

- **No projection drawer.** `project_cash_flow` is published by the engine (`finance.ts:1189`) with the honest `payables_only` basis, yet no component calls it; the desk's nearest analog is a deadline list (`finance-desk.tsx:715`).
- **Covenant headroom is not at a glance.** The KPI header prints `Not published` for it (`office-dialog.tsx:335`) while the covenant table shows threshold and actual separately (`finance-desk.tsx:1845`); the player must do the subtraction.
- **The credit dialog does not preview the deal.** `action-catalog.ts:1389` exposes amount only; rate, fees, cash in, debt after, monthly payment and covenant effect appear, if at all, after the fact in the receipt (`action-dialog.tsx:924`).
- **Receipts list money, not consequences.** `action-dialog.tsx:905` keeps at most four `*Cents` entries; the covenant light after and the headroom left are not repeated.
- **No alerts inbox.** High-severity payables are badges in a scroll box (`finance-desk.tsx:1544`), not an inbox where each alert names severity, the exact tool and a resolve action.
- **The payable wall is not grouped.** Rows are one flat list sorted by days (`finance-desk.tsx:715`); there is no week grouping with a week total or a funding-source line.
- **No season solvency verdict.** Nothing states whether disciplined borrowing kept the farm solvent, marks a tight window survived, or shows both NAV bases in a recap.
- **The lender package flow is thin.** Package documents and review windows are not a guided checklist, so a frozen line has no visible next step.

## Proposed UX

One Money desk, calm and dense, with the Cash room as its first section and everything else one layer down:

1. **Cash room header:** a large cash number, debt, NAV with a basis toggle, a drawn/limit bar, a rating chip, a covenant light and the next payable chip. Beneath it, a single `Projection` button.
2. **Projection drawer:** a small table of payables by date against cash, the shortfall band highlighted, and the fixed note "This projection lists known payables only; receivables and scheduled income are not included." A "not included" list sits beside it, and an unscheduled payable reads `not projected`, never 0.
3. **Payable wall:** rows grouped by week with a week total; each row has amount, date, funding source (`cash`, `line`, `coming`) and one pay action. A `Coming` lane holds pending disbursements so they never count as cash.
4. **Credit cards:** operating line, term loan, emergency micro - limit, drawn, rate with its source ("set by the lender from your rating"), next payment, headroom and a draw/repay verb.
5. **Covenant board and collateral shelf:** threshold, current, headroom, status word plus light, last check, needed documents; each pledged asset with value, lien, and release.
6. **Alerts inbox:** severity, one line, the exact tool it points to, resolve. No high-severity alert is ever truncated.
7. **Season recap:** cash, debt, both NAV bases, interest and fees paid, covenants hit or missed, and a plain solvency sentence.

The borrowing dialog stays one layer: Amount → Review → Receipt. Amount is bounded by headroom or balance, in whole dollars, with a `$` chip, a `pay the full amount` shortcut and live headroom under the field. Review shows rate, fees, cash in, debt after, monthly payment, covenant effect and remaining headroom, each tagged settled or estimate. The receipt settles cash and debt rows together and offers `Do another`.

## Data and server needs

- Add `project_cash_flow` and `get_upcoming_obligations` to the action catalog and render their output in the drawer (`finance.ts:1123`, `:1189`).
- Publish covenant headroom per covenant in the lender slice, or compute it in `covenantRows` from threshold, actual and direction (`finance-plan.ts:320`) and label it derived.
- Carry rate, fee, cash-in, debt-after and covenant-after into the preview details so Review can show them before confirm.
- Group obligations by week in `obligationRows` (`finance-plan.ts:965`) with a week total and a funding source.
- Feed the recap from `settlementRecap` (`settlement-plan.ts:411`) plus the ledger's bankruptcy classification, and mark a tight window from the cash series.
- Keep `Not published` for anything the engine withholds (for example private approval odds).

## Accessibility

- Keyboard path: Cash room → card → dialog → confirm; the wall navigable by arrows; focus trapped and returned to the originating card on Escape.
- No colour-only covenant or cash status: light, icon and word ("Watch - 92% of threshold").
- Money in tabular figures with a currency unit and cents where appropriate; dates written out with relative days.
- The projection table has a text summary; any cash chart has a table toggle.
- Reduced motion turns off counters and warning pulses; values appear final.
- At 360 px the header stacks number over number, wall rows and credit cards go one column, card verbs are 44 px targets, axe is clean, and the amount field's accessible name matches "Amount, dollars".

## Player mental model and learnability

- **Prerequisites:** a loan has a principal, a rate and a due date; cash on hand differs from wealth; obligations arrive on dates.
- **Likely misconception:** cash equals profit, or a higher line is free money. The header keeps cash, debt and NAV side by side and every draw shows debt after; the recap is the correction.
- **First success:** paying one payable and watching the wall shrink.
- **Teaching order:** payables, projection, operating line, interest, term credit, covenant, collateral.
- **Safe practice:** practice mode; every borrow, repay and refinance is previewed with its cash, debt and covenant effect; nothing submits without confirm.

## Usability risks

- **The projection is trusted as a full forecast** - prevention: the drawer states payables-only and lists what is excluded; recovery: the financial report's historical cash flow sits beside it.
- **NAV is assumed to equal cash or resale value** - prevention: the basis toggle labels what NAV includes and cash stays a separate line; recovery: the bucket breakdown.
- **A lien block looks like a bug** - prevention: the blocked card names the loan and the release tool; recovery: a link to the release action.
- **A pending disbursement is counted as cash** - prevention: pending credit lives in its own `coming` lane; recovery: cash updates only when posted.
- **A missing projection value reads as zero shortfall** - prevention: an unscheduled payable shows `not projected` and is listed; recovery: historical cash flow for comparison.
- **A rate looks player-chosen** - prevention: the rate is read-only with its source; recovery: the credit status panel explains its drivers.
- **A covenant row is disabled with an invisible reason** - prevention: the action says why under it ("missing: balance sheet"); recovery: the checklist links the missing document.

## Emotional experience and pacing

- **Before:** alertness - the farm is a business and the week has a shape.
- **During:** steady care while reading a covenant or comparing a draw to a repayment; a spike of tension at a breach warning.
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
- Is the emergency micro credit a lesson or a crutch?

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
- [ ] No raw tool name, engine id or JSON appears on the Cash room, a credit card or a receipt; the line, loan and asset are named as the player knows them.
- [ ] Every amount is bounded by the headroom or balance, unit-labelled and defaulted; an over-limit entry shows its error at the field.
- [ ] A borrowing ends in an in-dialog receipt, and a test names it: drawing the line updates cash and debt together and the covenant headroom after.

## Core dependencies (out of scope)

- Underwriting, credit products, rates, caps, denial reasons, disbursement timing and interest accrual are engine authority.
- Covenant thresholds, tests, remedies, borrowing base, collateral eligibility and lien enforcement are engine rules.
- The Night finance order, payable items, overdraft distress and bankruptcy classification are engine authority.
- Ledger postings, NAV computation and invariant checks are engine state the UI reads.
- Any value the engine does not publish (for example a lender's private approval odds) keeps an honest unavailable state instead of a UI estimate.
