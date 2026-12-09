# The tax-aware farmer

## Verdict
Playable with manual fallback. Every tax, land, machinery-disposal and financial-statement tool is present in the Manual tool browser, but Guided Farm has no tax surface at all and its generic "Buy equipment"/"Order supplies" buttons open forms that cannot be completed, so the whole tax-timing loop is an expert manual workflow.

## Player loop
- Each morning, read the measured tax position: taxable income, recorded purchase basis, §179/bonus/MACRS outputs, prepaid estimates, property-tax installments, filing window and any penalty exposure.
- Once per crop year, elect an asset class or expensing treatment, then time capital purchases and disposals so the election, prepaid caps and depreciation schedule line up.
- Pay estimated tax before filing day; file on or after day 300 with the recorded election and let Night apply prepayments, refunds, underpayment penalties, property tax and land-sale gains.
- At year end, close the period and read the P&L, balance sheet and cash-flow statement; reconcile tax due, refunds, penalties and terminal NAV, then repeat for the next crop year.

## Required actions
Orientation and reads: `get_tax_status`, `get_tax_forms`, `get_upcoming_obligations`, `get_finance`, `get_nav_breakdown`.
Elections and filings: `set_tax_election`, `file_tax_return`, `pay_estimated_tax`.
Capital timing: `buy_machine`, `sell_machine`, `sell_structure`, `buy_land`, `sell_land`, `order_input`.
Year-end: `get_financial_report`, `close_period`, `get_balance_sheet`, `get_cash_flow_statement`.
Clock: `end_phase`, `advance_one_day` (Night settles tax, property tax and gain postings).

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Read tax position (`get_tax_status`, `get_tax_forms`, `get_upcoming_obligations`) | No | Yes: tool browser, result lands in Inbox | Partial: model may call it, but no strategy brief | Guided shows no taxable income, basis, prepayments or filing-window state |
| Elect treatment (`set_tax_election`) | No | Yes: declared schema form (`assetClass`, expensing/cost fields) | Partial: same brief gap | No Guided entry point or explanation of the election |
| File return (`file_tax_return`) | No | Yes: schema form with expensing/deduction aliases | Partial | No Guided filing card, no day-300 countdown, no "file" suggestion |
| Pay estimates (`pay_estimated_tax`) | No | Yes: amount form | Partial | No prepayment target or safe-harbor guidance in either mode |
| Buy machine (`buy_machine`) | Button "Buy equipment": opens a dialog with no machine, cost or financing inputs because the Shop prefill is unreachable | Yes: full union schema plus machine picker for `machine_id` | Partial | Guided button is a dead end; `GameScreen.tsx:112` declares `shopOpen` but only lines 765 and 768 ever set it, both to false |
| Order input (`order_input`) | Button "Order supplies": empty form unless opened from the Shop | Yes: product/crop pickers, quantity, variety/refuge fields | Partial | Same unreachable Shop; no quantity or product control in Guided |
| Sell machine/structure (`sell_machine`, `sell_structure`) | No | Partial: machine picker works; `structureId` is an optional entity field with no records, so it is hidden | Partial | No Guided disposal action; structures cannot be addressed |
| Buy/sell land (`buy_land`, `sell_land`) | No | Partial: `buy_land` shows `parcelId` as text (required via `allOf`); `sell_land` hides it as an optional entity field | Partial | No parcel picker or land list; land cannot be sold |
| Year-end statements (`get_financial_report`, `close_period`, `get_balance_sheet`, `get_cash_flow_statement`) | No | Yes: read-only results in Inbox; `close_period` is a form | Partial | No statement view; results are plain Inbox text |
| Advance phase/day | Yes: "Finish phase"/"Next day" buttons | Yes: phase/day/reflection buttons | Yes: job runs the clock | None |

## Critical gaps
- **No tax workspace in Guided Farm.** The action catalog has no tax action, the farm board has no tax entity, the journal deadlines tab shows a deadline's kind, days and amount but not its enabling tool, and suggestions never mention a filing.
- **Guided's Shop entry is unreachable.** `ShopDialog` is rendered in `GameScreen.tsx` but `setShopOpen(true)` is never called; only `setShopOpen(false)` exists. Buying equipment, ordering supplies, hiring or training therefore open dialogs with only the fields the catalog can derive, and several have none.
- **Guided forms expose only required arguments plus a fixed extra list.** `deriveInputs` (`action-catalog.ts`) never shows optional tax levers such as `expensingLimitCents`, `assetCostCents`, `deductionsCents`, `variety`, `refuge` or `seedLotId`. Even if the Shop opened, the tax-specific levers stay hidden.
- **No parcel, structure or contract entity pickers.** `TurnContext` offers fields, herds, work orders, machines, workers, housing, products and crops only. Some ids must be typed from raw Inbox payloads; others (optional entity fields such as `structureId` on `sell_structure` and `parcelId` on `sell_land`) are hidden entirely.
- **The plan queue cannot carry tax work.** It batches chores from the Guided catalog only; since no tax action is in the catalog, elections, prepayments and filings must be submitted one Manual call at a time.
- **No seed field in human modes.** The server accepts `seed` in `CreateSessionRequest`, but both Guided and Manual forms expose only "Blind seed", so a scenario cannot be reproduced at a fixed seed without the AI cockpit.
- **AI cockpit cannot carry the strategy.** The job form has model, provider, seed, years, days, observability and perturbation, but no prompt or stance field, so automation cannot be told to play a tax-timing strategy rather than a generic farm.

## Recommended UX
- Add a **Tax** card to Guided Farm: filing-window countdown, taxable income, prepaid estimates, property-tax installments, projected penalty, and buttons for `get_tax_status`, `pay_estimated_tax`, `set_tax_election`, `file_tax_return`. Use the existing schema-driven form, but render the election and filing fields as first-class controls with the recorded basis shown beside them.
- Wire the Shop dialog to a visible "Shop" button (or remove it) and give the equipment/inputs tabs real prefills: equipment id and price for `buy_machine`, product and quantity for `order_input`. Add a "Buy land" flow sourced from a parcel list.
- Add entity options for parcels, structures, contracts, facilities and seed lots to `TurnContext`, and let optional entity-id fields fall back to a searchable free-text input instead of being hidden.
- Add a scenario launcher (seed, opening scenario, days) shared by Guided and Manual, and a "strategy brief" field to the AI cockpit job form.
- Make Guided's journal rows actionable: show the deadline's enabling tool as a button, and render Inbox `details` rather than only `text`.

## Priority
P0: Guided tax card and the unreachable Shop (both block the persona's core actions). P1: parcel/structure pickers and seed entry. P2: statement viewer and AI strategy brief.

## Acceptance script
1. Start a Guided farm with a 365-day horizon. Open "What will you do?" and confirm no tax action is listed; open the deadlines tab and confirm a tax deadline row has no enabling-tool button.
2. Open any action, click "Advanced: manual mode", and land on `/play?session=...`.
3. In Manual, search `get_tax_status`, run it, and confirm the Inbox card shows the tax readout with details and raw payload.
4. Search `set_tax_election`, pick an `assetClass`, stage and submit; confirm the result and the updated tax readout.
5. Search `pay_estimated_tax`, enter an amount, submit, and confirm cash decreases and prepaid tax increases.
6. Advance to day 300+, search `file_tax_return`, submit, and confirm the return is accepted once and rejected on a second attempt.
7. In Guided, click "Buy equipment" and confirm the dialog has no machine selector; then confirm the Shop never appears from any button.
8. In the AI cockpit, confirm there is no field for a strategy prompt; only model, seed, years/days and advanced observability options exist.

## Core dependencies (out of scope)
- Opening-scenario/ruleset selection is not part of `CreateSessionRequest`; the UI cannot start a named scenario or difficulty in human modes. Needs protocol/server support.
- The prompt's current notes still list TAX-01 (no public election mutation) as open. If current source still lacks a caller-visible election control, that is core-side; the frontend can only surface whatever `set_tax_election`/`file_tax_return` accept.
- Underpayment penalty and tax-audit settlement are Night-owned; the UI can only observe them.
