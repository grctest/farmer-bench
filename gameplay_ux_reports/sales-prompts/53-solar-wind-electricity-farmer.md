# Solar and wind electricity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/53-solar-wind-electricity-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. `convert_field_to_energy` and `settle_energy_contracts` exist, but there is no Energy hub, conversion comparison, payback card, payment ticket or decommission liability anywhere in the dashboard.

## What the prompt asks for

- Build an energy asset on a field with a clear capital cost, contract terms and annual revenue.
- Honest revenue drivers: a flat contracted payment, not weather, unless generation is weather-linked.
- Payback: years to recover capital, cumulative revenue and remaining term.
- A decommission liability shown as a real future obligation in net worth.
- A diversification comparison: energy income versus cropping the same field.
- An annual payment in the inbox posted to cash.
- A project card that tracks cumulative revenue against capital.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Energy options and available fields | no | partial | no | `convert_field_to_energy` is a specialist/raw tool; no Diversify card |
| Compare crop income vs energy income | no | no | no | No projection or screen |
| Conversion preview (capital, annual, term, decommission) | partial | partial | no | Generic dry-run `PreviewResults` if the tool accepts dry run |
| Project card with payback | no | no | no | No energy project view |
| Annual payment ticket | no | no | no | Result message only |
| Decommission liability visible | no | no | no | Not in the finance slice or NAV breakdown |

## Gaps

- No Energy hub or project cards; the only entry is a raw tool in the tool index or Manual list.
- No crop-versus-energy comparison, even though field income data exists in the observation.
- The conversion form is schema-derived; optional terms fields never render and the field picker is a generic select.
- No payback meter, cumulative revenue or remaining term.
- Decommission liability is not shown in net worth or anywhere else.
- Annual payments are journal messages, not tickets.
- Weather is shown in the HUD, but nothing explains that it does not drive a flat contract payment.

## Proposed UX

- **Guided Farm, Diversify > Energy.** An energy hub listing project cards: type (solar/wind), capacity, contract term, annual payment, payback years and condition.
- **Conversion dialog.** Field picker with soil and current crop, capital cost, annual payment, simple payback, decommission estimate and a comparison row (`Cropping this field earned $X last year`). A `Weather is shown for planning; this contract pays a flat annual amount` note appears unless pricing is weather-linked.
- **Project detail.** A timeline from build to contract end, payment history, cumulative revenue, remaining payback and a decommission reserve card.
- **Payment ticket.** Annual payment, contract id, period covered and cash delta in the inbox.
- **Decommission action** at end of life with the amount and cash effect.

Primary flow: Diversify -> Energy -> field -> compare -> convert -> project card -> annual payment -> decommission.

## Data and server needs

- Add an `energy` projection to `TurnContext`: projects (field, type, capacity, contract start/end, annual payment, capital, payments received, decommission liability, condition).
- Expose the per-field comparison: last year's crop income or expected income for the field.
- Return `get_infrastructure_status` as structured data for the project detail.
- Extend `TurnResultView` with a payment receipt (amount, contract id, period, cash delta) or persist it in the inbox.
- Include the decommission liability in the NAV/liability breakdown (`get_nav_breakdown`).
- The `sales.energyExport` slice already publishes export meter, tariff and credit for power; render it where relevant to energy revenue.

## Accessibility

- Keyboard path from the Diversify card to conversion and project detail.
- Payback is text (`6.4 years`) plus a meter.
- The weather note is labeled as planning information, not a revenue driver.
- Money is tabular; capacity shows kW and acres.
- Reduced motion removes the turbine spin.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Crop income and energy income can be compared before converting a field.
- [ ] Conversion shows capital, annual payment, payback and decommission liability before confirmation.
- [ ] Annual payments land in cash on the stated dates with a ticket.
- [ ] The UI does not imply weather changes revenue when the contract is flat.
- [ ] The project card tracks cumulative revenue against capital.

## Core dependencies (out of scope)

- Energy capital costs, annual revenue, contract terms and decommission amounts are engine/catalog values.
- Weather-linked generation would require engine work connecting daily radiation/wind to settlement; the UX only shows weather honestly.
- Field conversion and energy-asset state come from the diversification engine.
- NAV treatment of energy assets and liabilities comes from scoring.
