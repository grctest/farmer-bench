# Used equipment sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/48-used-equipment-sale-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. `sell_machine`, `repair_machine` and condition data exist, but there is no machine card, valuation tab, binding warning or gain/loss receipt; the sale is a generic form whose only feedback is a result message.

## What the prompt asks for

- Condition made tangible: a meter, hours and a resale estimate that move together.
- Book value, resale value and cash in hand shown together with the gain or loss.
- Machines bound to work orders cannot be listed, with a clear way out.
- Depreciation and repair economics: a repair pays only if resale rises more than the cost.
- The quote comes from the engine, never a typed number.
- A channel comparison (direct vs auction) with net estimates.
- Cash and net worth both reflecting the sale.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Machine card with condition, hours, book and resale | no | partial | no | Holdings `Equipment` rows show condition and `down` only (`holdings-card.tsx:64`) |
| Repair with cost-versus-resale preview | partial | partial | no | `repair_machine` specialist form plus dry-run `PreviewResults` |
| Sell with gain/loss preview | partial | partial | no | `sell_machine` specialist form plus dry-run details |
| Work-order binding warning | no | no | no | A bound machine is refused by code after submit |
| Cash and net-worth update | partial | partial | no | Session cash badge; NAV is one number, no bucket breakdown |
| Compare direct vs auction channels | no | no | no | `list_machine_auction` is a separate raw tool with no comparison |

## Gaps

- No machinery shed in the Guided Farm: `buy-machine` is the only catalog action; `sell_machine` and `repair_machine` are buried in More tools.
- The Holdings equipment row shows condition but not hours, age, book value or resale estimate, even though the engine's `sales.assetSales.machines` slice publishes `quoteCents` and `bookCents`.
- No work-order binding check before submit, so the player discovers it only from a refusal.
- No gain/loss receipt; the journal shows a code and a short message.
- Net worth is a single NAV badge; there is no machinery bucket or per-machine expansion.
- No repair recommendation (`this repair costs more than it adds to resale`).
- No channel comparison, even though both direct sale and machinery auction paths exist.

## Proposed UX

- **Guided Farm, Machinery shed card.** A grid of machine cards: silhouette, name, year, hours, condition bar with word and percent, book value, resale estimate and a status chip (`idle`, `in use`, `in repair`).
- **Machine detail sheet.** Tabs `Overview`, `Work orders`, `Valuation`, `History`.
  - Valuation: hours, age estimate, condition, full-condition value, current value, a depreciation line with a sentence, and last repair.
  - Repair: a comparison table (option, cost, condition before/after, resale before/after, net gain, recommendation chip).
  - Work orders: crew, field and remaining days; a bound machine disables Sell with a reason and offers `Finish the job` / `Reassign`.
- **Sell sheet.** Channel selector (direct, auction), quote, fees, net cash, book value, gain/loss with sign and word, and a confirmation. If the machine is in use, show a warning with `Sell anyway` and the penalty.
- **Receipt.** `Sold tractor #12 for $18,400 (book $21,000): loss $2,600` in the inbox and journal, plus the net-worth change.

Primary flow: shed -> machine -> valuation -> repair or sell -> preview -> confirm -> receipt -> net worth.

## Data and server needs

- Render the existing `sales.assetSales.machines` rows (`machineId`, `quoteCents`, `bookCents`) from `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` by adding a typed `sales` field to `TurnContext` (`protocol.ts:647`).
- Add hours, age, full-condition value and depreciation to the machinery projection, or render `get_machinery_status` structured output.
- Expose work-order bindings per machine (work order id, operation, field, days remaining) in `TurnContext`.
- Add a NAV bucket breakdown (machinery, land, structures, livestock) from `get_nav_breakdown` to the Finance strip.
- Extend `TurnResultView` with a receipt (sale price, book value, fees, gain/loss, cash delta) or persist it in the inbox.
- Use the dry-run preview for repair and sale where the machinery tools accept it; if they do not, that is a tool preview gap.

## Accessibility

- Keyboard path from the shed to the machine, sell sheet and confirm.
- Condition uses a bar plus a word plus a percentage.
- Gain and loss show a sign and a word, not only color.
- Money is tabular; hours and acres carry units.
- Reduced motion removes the shed-door animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A machine can be inspected, valued and sold without a tool name.
- [ ] Condition visibly changes the resale quote.
- [ ] The sell sheet shows book value, resale, fees, net and gain/loss before confirmation.
- [ ] A machine in use is blocked with a path to free it or an explicit penalty.
- [ ] Cash and net worth both reflect the sale, and the journal shows the gain/loss.

## Core dependencies (out of scope)

- Condition, hours, book value and resale formulas are engine values; the UI displays them.
- Work-order binding and machine state come from the machinery/work-order system.
- Gain/loss accounting and the machinery NAV bucket come from the finance/scoring engines.
- Auction versus direct channel pricing depends on the market engine.
