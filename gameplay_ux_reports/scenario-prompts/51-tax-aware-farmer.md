# Tax-aware farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/51-tax-aware-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

The tool layer has grown a lot since the old report - `set_tax_election` now records a real election (`tax.ts:305-377`), `get_tax_forms` and `get_tax_status` exist, property tax posts at Night, and close/balance-sheet/cash-flow tools exist - but the player-facing surface has barely moved: the Money desk still carries only a "Tax sheet" of four money lines, filed/extension badges and up to three verbs (`finance-desk.tsx:354-411`). What works: all three tax verbs are reachable from the sheet, the action dialog has a dry-run Review stage and a receipt, property-tax dates appear on the finance calendar and in the deadline list, the season recap has two tax rows, and the Integrity desk shows a live trial balance. The biggest remaining gaps are the missing Tax desk header (filing window, next installment, basis this year), no election sheet that puts the engine value beside a clearly labelled preview, no basis ledger, no filing checklist, no property-tax card and no close sheet; on top of that, previews and receipts print raw cents, camelCase keys and internal marker prefixes, and the election is described as choosing "how the farm files, such as cash or accrual" (`action-catalog.ts:1433-1434`), which is not what the engine records.

## What the prompt asks for

- See the tax position from one state-derived view: measured income, purchase basis, §179/bonus/MACRS outputs, prepayments, property-tax installments and filing state.
- Understand elections: compare what-if forms with the actual election, and know which election the engine records and which the player cannot choose.
- Time capital purchases: basis, prepaid-expense accounting and depreciation consequences shown before money moves.
- File without penalties: the day-300 window, one filing per crop year, measured income, prepayment application or refund, unsupported-deduction assessment, and an underpayment penalty explained with its shortfall and rate.
- Keep property tax and gains straight: Night-schedule installments, land-sale gains posted once, and honest machine/structure disposal treatment.
- Close the year: real P&L, balance sheet and cash-flow views with a reconciling trial balance.
- Prove the plan: tax due, refunds, penalties, property tax, gains, prepaid assets and terminal NAV across a season and a second filing cycle.
- Guided screens: Tax desk header, election sheet, basis ledger, filing checklist, property-tax card, close sheet, season recap, and an empty state.
- Feedback: basis recorded, depreciation/expensing effect, cash out and tax due after, before commitment; a receipt plus journal line after; warnings for a closing window, unpaid estimate, property tax due, unposted gain, ignored deduction.
- Accessibility: keyboard path, no colour-only status, units, table views, reduced motion, 8th-grade copy with basis/depreciation/§179/MACRS/prepayment/underpayment explained on first use, 360 px stacking, 44 px money targets, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tax position: income, basis, deductions, prepayments, installments, filing state | partial | partial | no | Tax sheet shows only four money lines and two badges (`finance-desk.tsx:371-385`); the desk view has no basis or installments (`protocol.ts:1880-1887`, `observe-views.ts:5821-5831`). Manual `get_tax_status`/`get_tax_forms` return the full form (`observe.ts:1771-1784`, `finance-filings.ts:166-199`) but render as generic flattened details (`preview-details.ts:20-64`). Mission control has no tax view (`AIScreen.tsx:421-442`). |
| Filing window and once-per-year guard | partial | partial | no | Window and once-per-year are enforced inside the tool (`finance-tax.ts:170-194`), but the sheet only shows a "Return filed" badge (`finance-desk.tsx:380-385`); `get_tax_forms` does publish quarterly due days and `yearEndComplete` (`finance-filings.ts:151-155`, `:189-198`). |
| Election state and what-if comparison | partial | partial | no | The election now mutates (`finance-tax.ts:105-156`; `tax.ts:305-377`) with an asset-class picker (`action-fields.ts:981-994`), but the current election is never shown beside a preview, and the catalog copy describes a filing method (`action-catalog.ts:1431-1436`). Manual `get_tax_forms` returns `election` plus `validation.ignoredArgs` (`finance-filings.ts:174-188`), not a labelled preview. |
| Basis ledger per asset | no | partial | no | No per-asset UI anywhere; basis is stored per asset in funds (`tax.ts:43-71`) but only an aggregate is read (`finance-filings.ts:127-145`). |
| Estimated payment bounded by cash, safe-harbour default, cash after | partial | partial | no | Server rejects `<= 0` and more than cash (`finance-tax.ts:60-72`); the dialog renders a bare "Amount cents" number with no max, no default and only a small dollar echo (`action-inputs.tsx:718-720`, `:743-784`). Nothing computes a safe-harbour shortfall (`tax.ts:437-444` has only the penalty formula). |
| File return: assessed tax, prepayment application, refund or penalty with reason | partial | partial | no | The tool assesses and posts (`finance-tax.ts:232-322`) and returns the figures (`:357-374`); the preview flattens them to camelCase keys and the banner prints raw values (`outcome-banner.tsx:596-609`). `ALREADY_FILED` copy talks about an "application" and the Programs desk (`language.ts:104-105`), and the penalty notice uses `c` cents (`tax.ts:889`). |
| Property-tax installments with dates and posted amounts | partial | partial | no | Engine accrues on day 1 and pays installments on days 31/214 (`property-tax.ts:77-98`); the finance calendar marks the dates (`finance-plan.ts:787-795`) and journal deadlines show days and amount (`journal-panel.tsx:823-889`), but there is no card, assessed value, parcel or posted/due state, and the notice prints cents (`obligations-night.ts:621-624`). |
| Capital purchase timing: basis and depreciation before money moves | partial | partial | no | The buy preview lists machine fields and price (`machinery.ts:1281-1309`) but never basis, election or depreciation; `buyMachine` records basis silently (`equipment-acquisition.ts:60-74`). |
| Sale gains and disposal treatment shown honestly | partial | partial | no | `sell_machine` returns book value/gain/loss (`machinery.ts:1583-1602`); `sell_land` returns cost basis and capital gain (`leases.ts:1283-1305`); no pending/posted state or capital-vs-ordinary explanation, and notices print ids and cents (`tax.ts:1220`, `:1343`). |
| Year-end close: P&L, balance sheet, cash flow, trial balance | partial | partial | partial | Integrity desk has a trial balance and cash bridge (`integrity-desk.tsx:450-535`); the close/BS/CF tools exist (`finance-tax.ts:380-508`) but no close sheet; RunDetail's Money tab shows a finished run's trial balance (`RunDetail.tsx:971-1018`). |
| Season tax recap separating due, refunds, penalties, property tax, gains | partial | no | no | Only "Tax prepaid" and an estimated "Tax balance due" (`season-recap.ts:219-226`); no refunds, penalties, property tax, gains or "what changed your bill". |
| In-dialog receipt, journal line and link to the ledger | partial | partial | no | Receipt is the generic dialog receipt (`action-dialog.tsx:1043-1102`); the election receipt prints `markerPrefix` (`finance-tax.ts:147-151`) while the nested election is dropped by `primitiveDetails` (`manager.ts:337-351`); journal postings exist but nothing links the Tax sheet to them. |
| Empty state and first-use teaching | partial | partial | no | No empty state - the card simply renders zeros (`finance-desk.tsx:1226-1228`); glossary has "Tax basis" (`glossary.ts:848-853`) but there is no tax lesson (`action-fields.ts:1132-1247`) or hint (`hints.ts` has no tax entry), so tool descriptions are the only teaching (`action-catalog.ts:2703-2705`). |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but not the full requirement; no = nothing player-facing exists.

## Gaps

- **The Tax sheet is not a Tax desk.** No filing-window countdown, next property-tax installment, basis this year or "read the forms" link; the card is four numbers, two badges and three buttons (`finance-desk.tsx:354-411`). `TaxDeskView` cannot carry them (`protocol.ts:1880-1887`).
- **The election is a blind mutation.** `set_tax_election` records one election per crop year (`tax.ts:336-344`) but the dialog shows no current election, no engine value beside the choice, and no statement of what the engine decides from basis. Worse, the catalog says it chooses "how the farm files, such as cash or accrual" (`action-catalog.ts:1433-1434`) while the engine records an asset-class MACRS/bonus election (`tax.ts:182-212`).
- **Ignored aliases are invited, then only named.** The election dialog offers optional `expensingLimitCents` and `assetCostCents` (`action-fields.ts:450-453`, `:992-993`) that the engine always ignores (`tax.ts:263-266`, `:315-322`); after committing, the receipt shows them as strikethrough raw chips (`outcome-banner.tsx:382-394`).
- **No basis ledger and no per-asset data.** Cost, acquisition year, remaining basis, depreciation this year, election applied and a link to the purchase are all missing; the funds seam stores acquisition basis per asset (`tax.ts:43-71`) but depreciation accumulates farm-wide (`tax.ts:609-623`).
- **The filing deal is unreadable before confirm.** The dry-run flattens `taxDueCents`, `prepaidCents`, `payableCents`, `refundCents` and nested `election`/`violations` into dotted keys (`preview-details.ts:20-64`), then the banner prints them as unlabelled strings with no dollar format (`outcome-banner.tsx:229-235`, `:596-609`). The receipt repeats the same raw rows (`manager.ts:337-351`).
- **Wrong recovery copy for an already-filed year.** `ALREADY_FILED` says "This application is already on file. Check its status in the Programs desk." (`language.ts:104-105`) - it names the wrong object and the wrong desk, and no filed return or amendment path is shown (`finance-tax.ts:181-194`).
- **No property-tax card.** Installments are only a calendar marker (`finance-plan.ts:787-795`), a deadline row (`journal-panel.tsx:823-889`) and a notice with raw cents (`obligations-night.ts:621-624`); assessed value, parcel, posted amount and paid/unpaid state are not projected.
- **No close sheet.** `close_period`, `get_balance_sheet` and `get_cash_flow_statement` exist (`finance-tax.ts:380-508`) but are only reachable as raw tools; the only structured view is the Integrity desk trial balance (`integrity-desk.tsx:450-535`), with no P&L, balance sheet or cash-flow labels.
- **Absent figures read as zero.** `taxDeskView` coerces every missing number to 0 (`observation.ts:1661-1672`) and the card always renders money (`finance-desk.tsx:371-404`), so "not published" can never appear; `refundCents` is computed by the engine (`tax.ts:696`) but dropped by the view.
- **Tool ids leak into tax moments.** Deadline and notice rows say "Open pay_estimated_tax" / "file_tax_return" (`journal-panel.tsx:872-885`, `:958-970`), and the Money desk's nearest-deadline chip appends the tool id (`finance-desk.tsx:86-101`).

## Proposed UX

- **Tax desk header.** A section at the top of the Money desk: income, tax due, prepaid, balance or refund, filing window ("opens day 300 · 42 days"), next property-tax installment ("day 214 · $X due"), basis recorded this year, each with a unit and a source chip; a "Read the forms" link opens the forms view.
- **Election sheet.** One row per asset class with the engine's recorded election in words ("Machinery · MACRS 7 yr · bonus 40% · §179 $X") and a clearly marked **Preview** column (dashed border, "preview, not filed" chip) whose values never write state. A standing line: "The engine records the election from your purchase basis; you choose the asset class, one election per crop year." Hide ignored aliases or label them "ignored - the engine records this from basis".
- **Basis ledger.** One row per asset: name from the machine/structure/parcel record, cost, year acquired, basis remaining, depreciation this year, election applied, and a link to the purchase in the journal; a footer total that matches the tax view.
- **Filing checklist.** Rows for income measured, deductions applied (supported vs unsupported), prepayments ($X of $Y), day-300 window (open/closed with the date), file - each with a check, a due date and the result after filing. The file button is disabled with the window reason written out, plus "Pay an estimate now" beside it.
- **Payment dialog.** A dollar-labelled input bounded 0 to cash on hand, defaulted to the published quarterly or safe-harbour shortfall, with "cash after" shown live and a one-line explanation; a "not bounded - the engine will refuse" fallback is never used.
- **Property-tax card.** Parcel(s), assessed value, each installment amount and date, and posted/due/overdue with the Night posting that settled it.
- **Close sheet.** P&L, balance sheet, cash flow and a trial-balance strip that says pass/fail with both totals; each view labelled and given a table view with a text summary.
- **Season tax recap.** Separate lines for tax due, refunds, penalties, property tax, gains, prepaid assets and terminal NAV, plus a "what changed your bill" list built from the filed markers.
- **Receipt.** Every purchase, payment, election and filing ends on a tax block - basis recorded, depreciation/expensing applied, cash out, tax due or refund, penalty with shortfall and rate - plus the journal line and a "See the basis ledger" link.
- **Empty state and teaching.** "No tax events yet. A purchase or a sale records basis; the filing checklist opens near day 300." First-use explainers for basis, depreciation, §179, MACRS, prepayment and underpayment, reachable from the sheet and the glossary.

## Data and server needs

- Extend `TaxDeskView` (`protocol.ts:1880-1887`) with `refundCents`, filing-window start/remaining, quarterly due days and suggested amount (already computed in `finance-filings.ts:151-198`), next property-tax installment, basis recorded this year, an election summary, a penalty summary and an `enablingTool` per absent slice (the pattern `LenderDeskView` uses, `protocol.ts:1862-1873`).
- Publish property-tax state: `propertyTaxAccruedCents`, `propertyTaxInstallmentsPaid`, `propertyTaxAccrualYearIndex` (`finance-state.ts:25-27`), plus per-parcel assessed value from `agAssessmentCentsPerAcre` (`calibrated-finance.ts:499`).
- Add a per-asset basis projection over the `tax_basis:<assetId>` funds (`tax.ts:43-71`), joined to machinery/structure/parcel names; remaining basis needs accumulated per-asset depreciation, which is only stored farm-wide today (`tax.ts:609-623`).
- Publish a read-only election preview from `validateTaxElection` (`tax.ts:232-288`) and `get_tax_forms` (`finance-filings.ts:82-202`) so the UI can show actual beside preview without mutation.
- Return a typed filing preview from `stateDerivedTaxPosition` (`tax.ts:400-417`) and the file tool's `data` (`finance-tax.ts:357-374`) as labelled money fields instead of flattened camelCase.
- A safe-harbour or shortfall figure: the engine has only `underpaymentPenalty` (`tax.ts:437-444`) and the quarterly suggestion (`finance-filings.ts:194-198`); the UI must not invent one.
- Expose the canonical reports behind the close sheet: `close_period` (`finance-tax.ts:380-437`), `get_balance_sheet` (`:441-476`), `get_cash_flow_statement` (`:478-508`) and `get_financial_report` (`observe.ts:638`).
- Aggregate tax outcomes for the recap from the filed marker `tax_filed:<year>:<income>:<deductions>:<prepaid>` (`tax.ts:770`), the penalty marker (`tax.ts:773`), `CAPITAL_GAINS_TAXED_PREFIX` (`tax.ts:946`) and the gains account (`tax.ts:926`).
- Keep absent values absent: the observation currently fills zeros (`observation.ts:1661-1672`), which violates the prompt's "not published, never zero" rule.

## Accessibility

- **Keyboard:** the action dialog traps and restores focus (`use-focus-trap.ts:9-58`), but Escape only acts when the form is dirty and never on the receipt (`action-dialog.tsx:262-271`); a basis ledger with row links will need a visible focus order and row actions.
- **Names:** the Tax sheet buttons use action labels, but journal controls read "Open pay_estimated_tax" (`journal-panel.tsx:883`, `:969`) and ignored-arg chips use raw keys (`outcome-banner.tsx:382-394`), so accessible names carry internals.
- **No colour-only state:** the filed/extension badges carry words (`finance-desk.tsx:380-385`) and ignored chips use text plus strikethrough; a penalty card does not exist yet, and when it does it must carry the word "penalty" and the reason.
- **Units and figures:** the Tax sheet uses `money()` (`finance-desk.tsx:401`), but tax previews and receipts print bare integers (`outcome-banner.tsx:596-609`), notices say `c` (`tax.ts:889`, `:1220`) or "cents" (`obligations-night.ts:623`).
- **360 px:** the Tax sheet's two-column grid wraps (`finance-desk.tsx:397-404`) and the dialog is full-width on mobile (`action-dialog.tsx:308-316`); no tax table exists to test yet. Button `sm` is 28 px (`button.tsx:25`) and the number steppers are 28 px desktop / 40 px mobile (`action-inputs.tsx:737`, `:775`), below the 44 px target.
- **Reduced motion:** global CSS disables `fb-rise` and transitions (`global.css:216-231`) and `useCountUp` jumps to the final value (`use-count-up.ts:9-31`); the Tax sheet itself has no motion.
- **Axe:** not run in this static pass. Known risks: 10-11 px text in the Tax sheet and receipts (`finance-desk.tsx:405`; `outcome-banner.tsx` detail rows) below the 12 px play minimum, and no live-region announcement for the receipt's tax rows.

## Player mental model and learnability

- **Prerequisites:** tax is paid on income; assets lose value for tax over time; paying early can avoid a penalty; a sale can create a gain. The sheet assumes all four and teaches none.
- **Likely misconception:** that the election dialog chooses a filing method (the catalog literally says cash or accrual, `action-catalog.ts:1433-1434`), or that typing an expensing limit changes the deduction. The sheet never corrects either.
- **First success:** buying an asset and seeing its basis and depreciation in the ledger. Today a purchase shows a price receipt and the ledger is not on the Tax sheet, so this success is unavailable.
- **Teaching order:** basis from a purchase -> depreciation -> estimated payment -> filing -> property tax -> a sale gain -> year-end close. The UI currently jumps straight to a filing button.
- **Safe practice:** `get_tax_forms` is read-only and accepts hypothetical asset class/cost, but it is not labelled as practice; `set_tax_election` mutates once per year with no undo and no preview. There is no practice mode in the tax surface.

## Usability risks

- **Filling the election dialog's "Expensing limit cents" / "Asset cost cents" fields** - prevention: hide or label them as engine-ignored; recovery: the receipt names the ignored inputs and the basis ledger shows the election actually applied.
- **Reading "Amount cents" as dollars** - prevention: a dollar-labelled input that stores cents, defaulted and bounded, with cash after; recovery: the dollar echo (`action-inputs.tsx:782-784`) and the server's `INSUFFICIENT_FUNDS` refusal (`finance-tax.ts:63-72`).
- **Assuming a machine or land sale's gain posts as capital gain immediately** - prevention: the sale card says when the gain is classified and taxed; recovery: the ledger row once `applyPendingAssetSaleGains`/`applyPendingLandSaleGains` posts (`tax.ts:1358-1455`).
- **Reading a $0.00 balance as "no tax"** - prevention: absent figures say "not published" and a refund line appears when prepaid exceeds due; recovery: open the forms.
- **Treating the extension badge as a filed return** - prevention: "Extension memo - the return is still due"; recovery: the filing checklist.
- **Filing before day 300 and getting only a code** - prevention: the checklist shows the window and the estimate payable now; recovery: the same dialog offers the estimate action instead of a dead end (`finance-tax.ts:170-180`).

## Emotional experience and pacing

- **Before:** mild dread of paperwork. The Tax sheet gives four numbers but no orientation, so the dread is not answered by "here is where you stand".
- **During:** the Review stage creates a moment of care, but raw cents, camelCase labels and "Code: OK" make it feel like a debug console rather than a ledger - the opposite of the prompt's "every number has a rule and a source".
- **After:** relief is muted because the receipt never confirms the assessment in words; a penalty arrives as a notice with cents, turning resolve into confusion.
- **Peak and ending:** the year-end close with a balanced trial balance is the intended peak, but no close sheet exists - the Integrity desk trial balance is the only close-like moment - and there is no "what changed your bill" ending.

## Juice and feedback moments

- **Return filed** (level 2): the checklist folds to filed and the assessment counts to its value; reduced motion: final number (`use-count-up.ts:9-31`); sound: the existing generic `success` cue (`sfx.ts:12-16`), not a stamp, opt-in and off by default (`sfx.ts:48-50`).
- **Refund posted** (level 3): the refund line settles into cash; reduced motion: static final; sound: no coin cue exists - the palette is only success/failure/milestone/click (`sfx.ts:4`).
- **Penalty posted** (level 2): a calm amber card with the shortfall and rate; reduced motion: static card; sound: the existing `failure` cue (`sfx.ts:17-20`), opt-in.
- **Trial balance checks** (level 2): the pass strip settles with the two totals matching; reduced motion: static strip; sound: none.

## Open questions

- Should the election choice ever be the player's beyond the asset class - and if so, what preview and guardrails would keep it from feeling like a gamble?
- Is the forms view or the basis ledger the better first lesson for a new player who has never seen depreciation?
- How much of the return should be visible before the file button, given that the engine's assessed figure is not a filed return?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name (today the forms are only reachable through the tool index).
- [x] Every expensive or irreversible action has a preview and a confirmation (tax actions accept dry run, `registry.ts:235-247`, and the dialog has Review/confirm, `action-dialog.tsx:470-505` - though the preview is not legible and filing is not marked irreversible).
- [x] The result is visible in the journal/inbox and inspectable (ledger postings and notices exist; the receipt does not itemize them).
- [ ] What-if form fields are visually distinct from live values and never mutate state.
- [ ] The election sheet states which elections the engine records and which the player cannot change.
- [ ] Every purchase shows the basis it records before confirm, and the ledger keeps it once.
- [ ] The filing checklist shows the day-300 window, the once-per-year guard, the assessed tax, the prepayment application and any penalty with its reason.
- [ ] Property-tax installments show dates and posted amounts.
- [ ] The close sheet reconciles the trial balance and labels each statement view.
- [ ] The recap separates tax due, refunds, penalties, property tax and gains.
- [ ] Assets, parcels and filings are pickers; no raw id or tool name appears on the Tax desk or in its journal rows.
- [ ] Payment amounts are bounded by cash and defaulted to the safe-harbour shortfall, with cash after shown.
- [ ] What-if fields are labelled preview and cannot mutate state; the engine-recorded election is shown beside them.
- [ ] The filing preview shows assessed tax, prepayments and refund or penalty before confirm, and the receipt repeats them in words and dollars.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names that a what-if does not change the filed return.
- [ ] The election dialog and receipt name the election actually recorded (asset class, life, bonus, §179), never a filing method or an internal marker.
- [ ] Every tax preview and receipt formats money with units; no camelCase key or raw arg name is the only label.

## Core dependencies (out of scope)

- Calibration values - §179 cap and phase-out, bonus percentages, MACRS lives, per-acre assessment - are owned by calibrated finance (`calibrated-finance.ts:428-431`, `:499`).
- Per-asset accumulated depreciation and remaining basis are engine state: today depreciation posts from cumulative basis each year (`tax.ts:585-637`) and accumulates farm-wide (`tax.ts:609-623`), so a basis ledger needs an engine projection with that authority.
- Capital-gain classification (holding period, ordinary vs capital, pending markers) is engine authority (`tax.ts:1047-1058`, `:1358-1455`).
- Filing guards, underpayment-penalty math and property-tax posting dates are engine rules (`finance-tax.ts:158-377`, `tax.ts:816-894`, `property-tax.ts:77-98`).
- Ledger close, trial balance, P&L, balance sheet and cash flow are engine reports the UI displays (`ledger.ts`, `financial-report.ts`).
- Any value the engine does not publish (next year's exact bill, a safe-harbour figure) must stay absent rather than zero; the observation currently fills zeros (`observation.ts:1661-1672`), which is an engine/observation decision, not a UI one.
