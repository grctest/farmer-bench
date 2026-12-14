# Tax-aware farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/51-tax-aware-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine derives a complete tax position with basis, elections, MACRS depreciation, property tax, prepayments, penalties and filing guards, and the estimated-payment and return deadlines reach the Money desk, but there is no Tax desk, no basis ledger, no election sheet, no filing checklist and no close sheet, and the tax summary the engine publishes never enters the UI projection.

## What the prompt asks for

- See the tax position: measured income, purchase basis, §179/bonus/MACRS outputs, prepayments, property-tax installments and filing state from one state-derived view.
- Understand elections: compare what-if forms against the actual election state and know which asset-class or expense-versus-depreciate choice the engine records and which cannot be chosen yet.
- Time capital purchases: buy or sell machines, structures and land with basis, prepaid-expense accounting and depreciation consequences shown before the money moves.
- File without penalties: the day-300 window, one filing per crop year, measured income, prepayment application or refund, unsupported-deduction assessment and the underpayment penalty explained if it posts.
- Keep property tax and gains straight: installments on the Night schedule, land-sale gains posted once, and machine/structure disposals shown honestly.
- Close the year: real P&L, balance sheet and cash-flow views with a trial balance that reconciles.
- Prove the plan across a season and a second filing cycle.
- A Finance desk with a Tax desk header, an election sheet, a basis ledger, a filing checklist, a property-tax card, a year-end close sheet and a season tax recap.
- Warnings for a closing window, unpaid estimates, property tax due, unposted gains and ignored deductions.
- Keyboard path, non-colour status, tabular money with units, table views, reduced motion and 8th-grade copy with tax terms explained.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tax position header (income, due, prepaid, balance, filed, extension) | no | no | no | `observe-views.ts:5022-5030` builds it; `protocol.ts:1191-1219` has no tax field; no `_astro` file reads `taxDueCents`, `filedThisYear` or `prepaidCents` |
| Tax desk or Tax tab | no | no | no | `office-dialog.tsx:104-108` sends the Money tab to the generic FinanceDesk; there is no tax entry in `TABS` (`53-189`) and no tax desk in `DESKS` (`191-215`) |
| Estimated-payment and filing deadlines | partial | partial | partial | `observe-alerts.ts:885-903` pushes day 90/180/270/360 estimates and the day-365 return with amount and enabling tool; `finance-desk.tsx:220-224,1021-1040` lists them; `suggestions.ts:307-320` surfaces one generic deadline |
| Pay estimated tax | partial | yes | partial | `pay_estimated_tax` (`finance-tax.ts:42-101`); it opens as a specialist schema form (`action-catalog.ts:1249-1264`); no amount guidance beyond the deadline quarter |
| File the return with checklist and guards | partial | yes | partial | `file_tax_return` (`finance-tax.ts:155-376`) enforces day 300 (`tax.ts:639`) and once-per-year (`finance-tax.ts:178-192`); no checklist; `language.ts:3-30` lacks `OUTSIDE_FILING_WINDOW` and `ALREADY_FILED`, so both fall back to generic words (`32-38`) |
| Election state and what-if comparison | no | partial | no | `set_tax_election` (`finance-tax.ts:103-154`); `tax.ts:141-190` validates, `262-336` applies; no form labels a preview, and `finance-tax.ts:130-140` returns violations and ignored args into an inbox receipt |
| Basis ledger per asset | no | no | no | Basis is stored on the funds seam keyed `tax_basis:<assetId>` (`tax.ts:22-45,56-75`); `records.ts:184-224` only walks object records, so basis rows never appear in `context.records` |
| Depreciation and expensing readout | no | partial | no | `tax.ts:412-466` schedules depreciation and `520-587` posts it at Night; the return tool exposes `depreciationCents`/`expensingCents` in its result (`finance-tax.ts:362-363`) but nothing renders them |
| Property-tax card | no | no | no | Installments are compliance requirements (`compliance-system.ts:99-116`) and Night obligations (`obligations-night.ts:558-594`); `property-tax.ts` has the assessment; the UI shows only a generic deadline row |
| Year-end close sheet with trial balance | no | partial | no | `close_period` returns the trial balance and balance sheet (`finance-tax.ts:377-434`); `get_balance_sheet` and `get_cash_flow_statement` (`435-500`) exist as forms; the Finance desk shows NAV buckets (`finance-plan.ts:441-477`), not a close sheet |
| Warnings: window closing, estimate unpaid, property tax, unposted gain, ignored deduction | partial | partial | no | Generic deadline and alert rows only; the underpayment penalty posts at Night with a notice (`lending-night.ts:130`, `tax.ts:758-838`) and the game UI has no notice surface, so it is discovered from cash |
| Season tax recap | no | no | no | `season-recap.ts:139-163` reports cash, debt, NAV and inventory only |
| Keyboard, non-colour, units, table views, reduced motion | partial | partial | partial | Forms use `action-dialog.tsx:84-92` with focus trap (`64`); `MoneyValue` marks estimates (`game-ui.tsx:87-111`); no status chips for filed/due/ignored/penalty; reduced motion `global.css:216-232` |

Legend: yes = surfaced and usable; partial = exists but incomplete, buried or read-only; no = absent.

## Gaps

- The tax summary is orphaned: `buildDesks` (`observation.ts:610-652`) copies a fixed key list and drops the top-level `tax` object, so even the raw readout is only visible in the evidence JSON dump (`RunDetail.tsx:439`).
- No election surface: `set_tax_election` exists, but no screen shows the current election, the asset class the engine recorded, or which caller assertions were rejected (`finance-tax.ts:130-140`).
- No basis ledger: the per-asset basis on the funds seam (`tax.ts:44-75`) has no view, so a purchase cannot be reconciled to its depreciation.
- No filing checklist: the day-300 window, once-per-year guard, prepayment application, refund and unsupported-deduction assessment are all in the tool (`finance-tax.ts:168-375`) and none are explained before the button.
- The underpayment penalty is posted silently at Night (`tax.ts:808-828`) and only a `notice` records it; the Guided UI shows no notices.
- Property-tax installments appear as anonymous deadline rows, not as a parcel card with assessed value, dates and posted amounts.
- No close sheet: the trial balance and the three statements returned by `close_period`/`get_balance_sheet`/`get_cash_flow_statement` are never laid out with a pass/fail strip.
- No tax terms in the glossary: `glossary.ts` has `basis` only as a market basis, not a tax basis, and no depreciation, MACRS, §179, prepayment or penalty entry.

## Proposed UX

- **Tax card in the Money desk:** a single card above the finance panels - "Tax this year: $X due · $Y prepaid · file from day 300" - with a `Read the forms` link and the next installment date. It opens the Tax desk as a dialog, not another office tab, so the Money tab stays one screen.
- **Tax desk header:** estimated tax due, prepaid, property tax next, filing window countdown, basis recorded this year, and one primary verb (`Pay an estimate`, `File the return` or `Review the close`).
- **Election sheet:** a table of current elections by asset with the engine-recorded class; what-if fields sit in a separate bordered block labelled `Preview - nothing is recorded`, and the note reads "The engine records the election from your purchase basis; you cannot change the asset class yet."
- **Basis ledger:** one row per asset - cost, year acquired, basis remaining, depreciation this year, election applied, source purchase link. Rows reconcile to the total basis.
- **Filing checklist:** income measured, deductions applied, prepayments, day-300 window, file - each with a check, a due date and the result after filing; the file button is disabled with the reason before day 300.
- **Property-tax card:** parcel, assessed value, installment amounts and dates, posted or due, with the Night posting note.
- **Close sheet:** P&L, balance sheet and cash flow side by side with a trial-balance pass/fail strip and `what changed` deltas.
- **Season tax recap:** tax due, refunds, penalties, property tax, gains and prepaid assets, plus one plain sentence per line ("A machine purchase lowered tax by $X because it was depreciated, not expensed").
- **Primary flow:** the deadline row -> Tax card -> header explains the estimate -> pay an estimate with the quarter and cash effect previewed -> file through the checklist -> the receipt shows assessment, prepayment applied, refund or penalty -> the close sheet reconciles.

## Data and server needs

- Project the observation `tax` summary (`observe-views.ts:5022-5030`) into `desks.finance` or a new typed `desks.tax` in `protocol.ts:931-962`.
- Expose basis rows (`tax_basis:*` on the funds seam), election state (`tax.ts:141-190`) and depreciation postings (`tax.ts:468-587`) as a typed desk view instead of only strings.
- Expose property-tax installment state from `property-tax.ts` and the Night obligation postings.
- Surface the `file_tax_return` detail keys (`taxDueCents`, `prepaidCents`, `refundCents`, `penaltyCents`, `ignoredArgs`, `supportedDeductionsCents`) in a receipt component.
- Add tax rejection codes to `language.ts:3-30` (`OUTSIDE_FILING_WINDOW`, `ALREADY_FILED`, `ALREADY_CLOSED`).
- Route tax notices into `context.alerts` or the journal so a Night penalty is not silent.

## Accessibility

- Keyboard path: Money tab -> Tax card -> dialog -> field -> confirm; the office keeps focus trapped (`office-dialog.tsx:305`) and the action dialog too (`action-dialog.tsx:64`).
- No colour-only status: filed, due, ignored and penalty each carry an icon and a word.
- Money is tabular with `$` and two decimals (`game-ui.tsx:89-111`); percentages to one decimal; dates written out.
- The close statements have table views with captions and text summaries.
- Reduced motion removes count-ups; final numbers appear.
- 8th-grade copy with basis, depreciation, §179, MACRS, prepayment and underpayment explained on first use.

## Player mental model and learnability

- **Prerequisites:** tax is paid on income; assets lose value for tax over time; paying early can avoid a penalty; a sale can create a gain.
- **Likely misconception:** entering a number in a form changes the tax outcome, or a what-if is a filing. The election sheet must say which fields preview and which the engine decides, and the receipt must show the assessed result.
- **First success:** buying an asset and seeing its basis and depreciation in the ledger.
- **Teaching order:** basis from a purchase -> depreciation -> estimated payment -> filing -> property tax -> a sale gain -> year-end close.
- **Safe practice:** practice mode; what-if forms never mutate; every filing is previewed with tax due and cash effect; nothing posts without confirm.

## Usability risks

- **A what-if is mistaken for an election** - prevention: preview fields are styled and labelled, with a line stating the engine records the election from basis; recovery: the filed return shows the real treatment.
- **The penalty appears without a cause** - prevention: the receipt explains the shortfall and rate; recovery: next year's estimate suggestion.
- **A land-sale gain is assumed to post immediately** - prevention: the sale card shows when the gain posts; recovery: the ledger row once posted.
- **The public report is assumed to be the full statements** - prevention: the close sheet labels each view and the trial-balance check; recovery: the named enabling view.
- **Trust risk - a generic deadline row is mistaken for the filing itself** - prevention: the row says `tax_return` with the enabling tool and the checklist repeats it; recovery: the filed receipt.

## Emotional experience and pacing

- **Before:** mild dread of paperwork, then curiosity as the forms make sense.
- **During:** careful, satisfying attention - basis, election, prepayment, a checklist that closes.
- **After:** relief at a filed return with a small refund; resolve when a penalty teaches.
- **Peak and ending:** the year-end close with a balanced trial balance is the peak; the recap's "what changed your bill" is the ending. Remove the feeling of an opaque authority: every number has a rule and a source.

## Juice and feedback moments

- **Return filed** (level 2): the checklist folds to filed and the assessment counts to its value; reduced motion: final value; sound: a stamp, opt-in.
- **Refund posted** (level 3): the refund line settles into cash; reduced motion: static final; sound: a quiet coin, opt-in.
- **Penalty posted** (level 2): a calm amber card with the shortfall and rate; reduced motion: static card; sound: one low note, opt-in.
- **Trial balance checks** (level 2): the pass strip settles with the totals matching; reduced motion: static strip; sound: none.

## Open questions

- Should the election choice ever be the player's, and if so with what guardrails?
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

## Core dependencies (out of scope)

- Tax rates, §179 limit, bonus depreciation percentage, MACRS lives and prepaid caps are calibration values; taxable income, depreciation schedules and penalty math are engine authority.
- Election recording, filing guards, underpayment penalties and property-tax Night postings are engine rules.
- Basis recording, capital gain on land, machine and structure disposals and prepaid input accounting are engine state.
- Ledger close, trial balance, P&L, balance sheet and cash flow are engine reports the UI displays.
- Any value the engine does not publish (for example next year's exact tax bill) keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): typed infrastructure/farm-plan/negotiation/custom-hire/land-enterprise slices; desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - The tax summary is orphaned: `buildDesks` (`observation.ts:610-652`) copies a fixed key list and drops the top-level `tax` object, so even the raw readout is only visible in the evidence JSON dump (`RunDetail.tsx:439`).
  - No election surface: `set_tax_election` exists, but no screen shows the current election, the asset class the engine recorded, or which caller assertions were rejected (`finance-tax.ts:130-140`).
  - No basis ledger: the per-asset basis on the funds seam (`tax.ts:44-75`) has no view, so a purchase cannot be reconciled to its depreciation.
  - No filing checklist: the day-300 window, once-per-year guard, prepayment application, refund and unsupported-deduction assessment are all in the tool (`finance-tax.ts:168-375`) and none are explained before the button.
  - The underpayment penalty is posted silently at Night (`tax.ts:808-828`) and only a `notice` records it; the Guided UI shows no notices.
  - Property-tax installments appear as anonymous deadline rows, not as a parcel card with assessed value, dates and posted amounts.
  - No close sheet: the trial balance and the three statements returned by `close_period`/`get_balance_sheet`/`get_cash_flow_statement` are never laid out with a pass/fail strip.
  - No tax terms in the glossary: `glossary.ts` has `basis` only as a market basis, not a tax basis, and no depreciation, MACRS, §179, prepayment or penalty entry.
- **Verification:** spot-checked in source: `TaxCard` (`finance-desk.tsx:351`) renders the tax desk view with file/pay/election verbs.
