# Tax desk - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/51-tax-aware-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Money desk has a Tax sheet with engine income, tax due, prepaid and balance, filed and extension badges and three verbs (file, pay an estimate, set an election), and the filing tool behind it carries the day-300 window, once-per-year guard, prepayment application, refund and unsupported-deduction assessment; but there is no election sheet with what-if values, no basis ledger, no filing checklist with a window countdown, no property-tax card, no year-end close sheet and no tax recap.

## What the prompt asks for

- See the tax position: measured income, purchase basis, expensing and depreciation outputs, prepayments, property-tax installments and filing state from one state-derived view.
- Understand elections: compare what-if forms against the actual election state and know which election the engine records and which the player cannot choose.
- Time capital purchases: basis, prepaid-expense accounting and depreciation consequences shown before the money moves.
- File without penalties: the day-300 window, one filing per crop year, measured income, prepayment application or refund, unsupported-deduction assessment and an explained underpayment penalty.
- Keep property tax and gains straight: installments on the Night schedule, land-sale gains posted once, disposals shown honestly.
- Close the year: real P&L, balance sheet and cash-flow views with a trial balance that reconciles.
- Prove the plan: tax due, refunds, penalties, property tax, gains, prepaid assets and terminal NAV across a season and a second filing cycle.
- Screens: a Finance desk with a Tax desk header, election sheet, basis ledger, filing checklist, property-tax card, close sheet and season recap.
- Feedback: basis recorded, depreciation or expensing effect, cash out and tax due after, before commitment; a receipt and journal line after.
- Never hide that an expensing alias was ignored, that a what-if is not a filing, or that a penalty has a reason and a rate.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tax position: income, due, prepaid, balance, filed, extension | partial | partial | no | Tax sheet card with four money lines and two badges (`finance-desk.tsx:351-410`, rendered `:1093-1096`; view `desk-views.ts:116-120`; wire type `protocol.ts:1744-1751`) |
| Filing-window countdown and once-per-year guard | partial | partial | no | Only a "Return filed" badge (`finance-desk.tsx:377-383`); the window exists in the tool (`finance-tax.ts:168-176`) but is not shown before opening it |
| Election state and what-if comparison | no | partial | no | `set_tax_election` action (`action-catalog.ts:1410-1416`) with asset class picker and optional expensing and asset cost (`action-fields.ts:438-442`, `:945-962`); no what-if view beside the actual election |
| Basis ledger per asset | no | no | no | Nothing lists cost, year acquired, basis remaining, depreciation this year or election applied |
| Estimated payment bounded by cash with a default | partial | partial | no | `pay_estimated_tax` rejects a non-positive amount and insufficient cash (`finance-tax.ts:45-100`); the form field is a raw cents number (`action-fields.ts` repay-style mapping) |
| File the return with assessment or refund | partial | partial | no | `file_tax_return` assesses 20%, applies prepayments, posts refund or penalty, refuses outside day 300 and on a second filing (`finance-tax.ts:158-360`); the receipt is the generic action receipt (`action-dialog.tsx:443-457`) |
| Penalty with its reason and rate | partial | partial | no | Unsupported-deduction assessment is returned in the result (`finance-tax.ts:220-260`); no underpayment-penalty card with shortfall and rate |
| Property-tax installments | no | no | no | No property-tax card in `finance-desk.tsx`; installments are not projected |
| Year-end close: P&L, balance sheet, cash flow, trial balance | no | no | no | No close sheet anywhere in `src/_astro/src`; the ledger/report tools exist server-side only |
| Season tax recap | no | no | no | No tax section in `season-recap.ts` |
| Tax concepts taught on first use | partial | partial | no | Basis is in the glossary (`glossary.ts:847-851`); no teach moment for depreciation, §179, MACRS or prepayment |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- The Tax sheet is four numbers and three buttons (`finance-desk.tsx:351-410`); there is no Tax desk header with a filing window, next property-tax installment or prepaid balance.
- No election sheet. `set_tax_election` is a bare form (`action-fields.ts:945-962`); the current election state per asset is never shown, so a what-if cannot sit beside the engine value.
- No basis ledger. Nothing shows an asset's cost, acquisition year, remaining basis, this year's depreciation or the election applied, and nothing links a row back to its purchase.
- No filing checklist. The day-300 window, the once-per-year guard, the assessed tax, prepayments applied and any penalty are only discovered inside the form or in its error (`finance-tax.ts:167-176`).
- The payment amount is an unbounded-feeling cents field; it is not defaulted to the safe-harbour shortfall and cash after is not shown beside it.
- No property-tax card and no land-sale gain card; a gain posts at the engine step with no visible pending state.
- No close sheet: the trial balance, P&L, balance sheet and cash flow are not surfaced, so "does it reconcile?" cannot be answered in play.
- No tax recap and no second-cycle comparison; the season recap has no tax lines.
- The Tax sheet says the figures are "engine figures for the year to date" (`finance-desk.tsx:405-408`) but does not distinguish a published figure from one the engine has not computed; a missing figure would read as a number, not "not published".
- No suggestion or hint for an unpaid estimate, a closing window or a property-tax due date; `hints.ts` has no tax entry.

## Proposed UX

- **Tax desk** as a section of the Money desk, with a header strip: income, tax due, prepaid, balance, filing window ("opens day 300 · 42 days"), next property-tax installment, basis recorded this year. Each figure is a number with a unit and a source chip.
- **Election sheet:** one row per asset class with the engine's current election in words ("MACRS · no §179 this year"), and beside it a clearly marked **preview** column with the what-if fields. A standing line explains: "Preview only - the engine records the election from your purchase basis." Preview fields never write state and are styled differently (dashed border, "preview" chip).
- **Basis ledger:** a table with one row per asset - asset picker label, cost, year acquired, basis remaining, depreciation this year, election applied, and a link to the purchase in the journal.
- **Filing checklist:** steps as rows - income measured, deductions applied, prepayments ($X of $Y), day-300 window (open/closed with the date), file - each with a check, a due date and the result after filing. The file button is disabled with the window reason written, never a silent disabled control.
- **Payment dialog:** a currency input bounded 0 to cash on hand, defaulted to the shortfall against the safe harbour, with "cash after" shown beside it and a one-line explanation of what the payment does to the balance.
- **Property-tax card:** parcel, assessed value, each installment amount and date, posted or due.
- **Year-end close sheet:** P&L lines, balance sheet, cash flow and a trial-balance strip that says pass/fail with the two totals. Each view is labelled and has a table view.
- **Season tax recap:** tax due, refunds, penalties, property tax, gains, prepaid assets, and a plain "what changed your bill" list.
- **Receipt:** every purchase, payment and filing ends on the generic action receipt (`action-dialog.tsx:443-457`) plus a tax block - basis recorded, depreciation or expensing applied, cash out and tax due or refund - and a link to the basis ledger.
- **Primary flow:** buy an asset -> read basis -> pay an estimate -> open the forms -> file at day 300 -> read the assessment -> check the close sheet.
- **Empty state:** "No tax events yet. A purchase or a sale records basis; the filing checklist opens near day 300."

## Data and server needs

- Extend `TaxDeskView` (`protocol.ts:1744-1751`) with the filing window start/remaining, the next property-tax installment, and the election state per asset class.
- Add a basis ledger projection: per asset, cost, acquired year, basis remaining, depreciation this year, election applied, source purchase id.
- Publish the what-if evaluation from `validateTaxElection` / `stateDerivedTaxPosition` (`finance-tax.ts:12-29`, `:200-230`) as a read-only preview that never mutates.
- Publish the assessed return preview (income, deductions, prepayments applied, payable or refund, penalty) before the file button.
- Surface the close reports (`buildFinancialReport`, `buildBalanceSheetReport`, `buildCashFlowReport`, `trialBalanceCents` - `finance-tax.ts:7-24`) behind the close sheet.
- Add property-tax installment rows and pending capital-gain rows to the observation.
- Add a tax aggregation to the season recap.
- Any figure the engine has not computed must be sent as absent so the card can say "not published", never zero.

## Accessibility

- Keyboard path: Money desk -> Tax card -> dialog -> confirm; the action dialog already traps and restores focus (`action-dialog.tsx:217-230`).
- No colour-only state: filed, due, ignored and penalty each carry an icon and a word.
- Money is tabular with units; percentages to one decimal; dates written out.
- The close statements and forms get table views and text summaries.
- Reduced motion turns off count-ups; final numbers appear.
- 8th-grade copy; basis, depreciation, §179, MACRS, prepayment and underpayment are explained on first use.
- At 360 px the header, basis ledger and checklist stack without horizontal overflow; money fields keep 44 px targets; axe is clean with the filing dialog open.
- Filed, due, ignored and penalty states are words in the accessible name, not only an icon colour.

## Player mental model and learnability

- **Prerequisites:** tax is paid on income; assets lose value for tax over time; paying early can avoid a penalty; a sale can create a gain.
- **Likely misconception:** that entering a number in a form changes the outcome, or that a what-if is a filing. The election sheet must label preview fields and show the engine value; the filing receipt is the correction.
- **First success:** buying an asset and seeing its basis and depreciation in the ledger.
- **Teaching order:** basis from a purchase -> depreciation -> estimated payment -> filing -> property tax -> a sale gain -> year-end close.
- **Safe practice:** practice mode; what-if forms never mutate; every filing is previewed with tax due and cash effect; nothing posts without confirm.

## Usability risks

- **A what-if is mistaken for an election** - prevention: preview fields are styled and labelled "preview, not filed" with the actual election beside them; recovery: the filed return shows the real treatment.
- **The penalty appears without a cause** - prevention: the receipt explains the shortfall and rate; recovery: next year's estimate suggestion.
- **A land-sale gain is assumed to post immediately** - prevention: the sale card shows when the gain posts; recovery: the ledger row once posted.
- **The close sheet is assumed to be the full statements** - prevention: the close sheet labels each view and the trial-balance check; recovery: the named enabling view.
- **A figure the engine has not published reads as $0 tax** - prevention: it says "not published", never zero; recovery: the link to the engine report.
- **An expensing alias is silently ignored** - prevention: the receipt lists ignored inputs; recovery: the basis ledger shows the election actually applied.

## Emotional experience and pacing

- **Before:** mild dread of paperwork, then curiosity as the forms make sense.
- **During:** careful attention - basis, election, prepayment, a checklist that closes.
- **After:** relief at a filed return with a small refund; resolve when a penalty teaches.
- **Peak and ending:** the year-end close with a balanced trial balance is the peak; the recap's "what changed your bill" is the ending. Remove the feeling of an opaque authority: every number has a rule and a source.

## Juice and feedback moments

- **Return filed** (level 2): the checklist folds to filed and the assessment counts to its value; reduced motion: final value; sound: a stamp, opt-in.
- **Refund posted** (level 3): the refund line settles into cash; reduced motion: static final; sound: quiet coin, opt-in.
- **Penalty posted** (level 2): a calm amber card with the shortfall and rate; reduced motion: static card; sound: one low note, opt-in.
- **Trial balance checks** (level 2): the pass strip settles with matching totals; reduced motion: static strip; sound: none.

## Open questions

- Should the election choice ever be the player's, and if so, with what guardrails?
- Is the forms view or the basis ledger the better first lesson?
- How much of the return should be visible before the file button?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] What-if form fields are visually distinct from live values and never mutate state.
- [ ] The election sheet states which elections the engine records and which the player cannot change.
- [ ] Every purchase shows the basis it records before confirm, and the ledger keeps it once.
- [ ] The filing checklist shows the day-300 window, the once-per-year guard, the assessed tax, the prepayment application and any penalty with its reason.
- [ ] Property-tax installments show dates and posted amounts.
- [ ] The close sheet reconciles the trial balance and labels each statement view.
- [ ] The recap separates tax due, refunds, penalties, property tax and gains.
- [ ] Assets, parcels and filings are pickers; no raw id or tool name appears on the Tax desk.
- [ ] Payment amounts are bounded by cash and defaulted to the safe-harbour shortfall, with cash after shown.
- [ ] The filing preview shows assessed tax, prepayments and refund or penalty before confirm, and the receipt repeats them.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names that a what-if does not change the filed return.

## Core dependencies (out of scope)

- Tax rates, the §179 limit, bonus percentage, MACRS lives and prepaid caps are calibration values; taxable income, depreciation and penalty math are engine authority.
- Election recording, filing guards, underpayment penalties and property-tax Night postings are engine rules (`finance-tax.ts:12-29`).
- Basis recording, land-sale gains, disposal treatment and prepaid input accounting are engine state.
- Ledger close, trial balance, P&L, balance sheet and cash flow are engine reports the UI displays.
- Any value the engine does not publish (for example next year's exact bill) keeps an honest unavailable state instead of a UI estimate.
