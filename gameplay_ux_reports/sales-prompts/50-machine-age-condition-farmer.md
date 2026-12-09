# Machine age and condition - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/50-machine-age-condition-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. Machine condition and repair tools exist, but the dashboard shows only a condition percentage in a Holdings row; hours, age, book value, full-condition value, depreciation and the repair trade-off are not rendered anywhere.

## What the prompt asks for

- Machine value explained as separate lines: hours, age, condition, full-condition value and depreciation.
- Repairs that visibly raise condition, value and net worth, so the investment compounds.
- A stable used-machine baseline the player can trust over time.
- Repair as a real trade-off: cost now versus value and reliability later.
- The result reflected in the net-worth breakdown, not a hidden ledger.
- A repair marked as not worth it when the numbers say so.
- A blocked repair that leaves the machine unchanged and explains why.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Valuation lines (hours, age, condition, values) | no | partial | no | Holdings equipment rows show `cond N%` and `down` only (`holdings-card.tsx:64`) |
| Repair comparison (cost vs condition/resale gain) | partial | partial | no | `repair_machine` specialist form plus dry-run `PreviewResults` |
| Repair updates machine card and net worth | partial | partial | no | Session cash and NAV badges only; no bucket breakdown |
| Depreciation explained | no | no | no | Not projected or rendered |
| Hours accrual from work orders | no | no | no | Not shown in any machine row |
| Sell using condition-scaled quote | partial | partial | no | `sell_machine` specialist form with dry-run details |

## Gaps

- The equipment row is an id, condition and optional `down` flag; no hours, age, book value or resale estimate.
- The engine's `sales.assetSales.machines` slice already publishes a realistic resale quote and book value per machine, but nothing renders it.
- No valuation tab, no depreciation line and no repair history.
- Repair has no comparison table and no recommendation; the player sees a generic preview.
- Net worth is one NAV number; the machinery bucket cannot be inspected or expanded.
- Hours and age are not shown, so condition has no context.
- A blocked repair (machine bound to a work order) is only a refusal code.

## Proposed UX

- **Guided Farm, Machinery shed > Machine health card.** Rows for each machine: name, hours, condition bar with word and percent, current value, book value and a status chip (`idle`, `in use`, `in repair`).
- **Valuation tab.** A stat row (engine hours, age estimate, condition %, full-condition value, current value), a depreciation sentence (`Age reduces value by X% per year`) and a repair history list.
- **Repair compare table.** Option, cost, condition before/after, resale before/after, net gain or loss and a recommendation chip (`worth it`, `not worth it`). Confirm posts the cost and updates the card.
- **Net-worth card.** Cash, machinery, structures, land, livestock and investments, with the machinery line expandable to per-machine values.
- **Hours card.** Hours this year, lifetime hours and a note that hours proxy age.
- Blocked repair shows `This machine is on work order #231` with `Reassign` and `Wait`.

Primary flow: shed -> machine -> valuation -> compare repairs -> repair -> updated card and net worth.

## Data and server needs

- Render `sales.assetSales.machines` (`machineId`, `quoteCents`, `bookCents`) from `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` by adding a typed `sales` field to `TurnContext` (`protocol.ts:647`).
- Add hours, age, full-condition value, depreciation and repair options to the machinery projection, or return `get_machinery_status` as structured data.
- Add work-order bindings per machine.
- Expose `get_nav_breakdown` in the Finance strip with per-bucket and per-machine values.
- Extend `TurnResultView` with a repair receipt (cost, condition before/after, value delta) or persist it in the inbox.

## Accessibility

- Keyboard path from the shed to valuation and repair.
- Condition is a bar plus a word plus a percentage; depreciation is a signed number with a sentence.
- The repair comparison is a table with a text recommendation.
- Values are tabular with currency units.
- Reduced motion removes the wrench animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see why a machine is worth what it is worth (hours, age, condition).
- [ ] Repair options show cost versus value gain before spending.
- [ ] A repair changes condition and value in the card and in net worth.
- [ ] Depreciation appears as an explained line, not a mystery drop.
- [ ] A repair that is not worth it is marked as such, and a blocked repair explains why.

## Core dependencies (out of scope)

- Depreciation rates, condition scaling and full-condition value formulas are engine values.
- Hours accrual depends on work-order recording in the machinery system.
- The machinery NAV bucket and net-worth aggregation come from the scoring/finance engines.
- Breakdown reliability modelling, if added, is engine work beyond this UX.
