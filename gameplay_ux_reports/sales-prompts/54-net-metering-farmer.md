# Net metering and grid power - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/54-net-metering-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. Power status, outage reporting, generator refuel and metered power export all exist as engine tools, but there is no Utilities card, usage panel, outage card or export explainer, so electricity is invisible except as a cash change.

## What the prompt asks for

- Electricity as a visible operating cost with usage, price and outage history.
- Power availability as a real constraint on irrigation, processing and automation.
- Outage reporting and recovery with consequences and costs.
- Honest handling of the export question: either a real sell-power path or a plain explanation pointing at what does earn money.
- No UI element implying net metering if it does not exist.
- A usage panel attributing cost to activities.
- A clear trail of what was offline and for how long.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Utilities card with power state and cost | no | partial | no | `get_power_status` read tool; text in the inbox |
| Usage and cost by activity | no | no | no | No projection or chart |
| Report an outage | partial | partial | no | `report_grid_outage` specialist form |
| Start/refuel generator | partial | partial | no | `refuel_generator` specialist form; generator state from power status |
| Sell surplus power | partial | partial | no | `sell_power_export` specialist form; no explanation of meter, tariff or credit |
| Honest export state | no | no | no | Nothing in the UI mentions export at all |

## Gaps

- No Utilities surface: power state, draw, monthly cost and generator status are prose from a read tool.
- No usage breakdown by activity or day.
- Outages are a raw tool call with no outage card, offline list, accrued cost or history.
- Power export exists in the engine (`sell_power_export`, alias `settle_power_export`) but is never explained or surfaced; a player cannot tell whether they can sell power, and the prompt's own premise that there is no export path is out of date for this build.
- No electricity bill card linking to the input market.
- No indication that automation or irrigation is paused for lack of power.

## Proposed UX

- **Guided Farm, Utilities card.** Power badge (`on`, `outage since day 213`, `partial`), current draw, this month's electricity cost, generator status and an `Outage history` link.
- **Usage panel.** Bars by day and activity (irrigation, processing, dairy, household) plus a table alternative and a summary sentence (`Processing is 62% of this month's draw`).
- **Outage card.** What is offline, since when, the cost of waiting, and actions `Report`, `Start generator`, `Wait`. It persists until cleared with the accrued cost.
- **Electricity bill.** Usage, rate, fixed fee and total, with a link to the input market.
- **Power-sale panel.** State plainly what exists: meter surplus kWh, published tariff, estimated credit and settlement day, with a `Sell surplus power` action. If the meter shows no surplus, the panel says `No surplus power to sell` and points to solar/wind or biogas revenue. Never a disabled mystery button.
- **Empty state.** `No utility problems today.`

Primary flow: Utilities -> bill/usage -> outage (if any) -> report/start generator -> power-sale panel -> sell or explain.

## Data and server needs

- Return `get_power_status` as structured data: grid state, draw, generator capacity/fuel, automation powered, metered surplus, export tariff and settlement day. The tool already reports these fields.
- Render the existing `sales.energyExport` slice (`exportMeterKwh`, `tariffCentsPerKwh`, `creditCents`) from `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`; add a typed `sales` field to `TurnContext` (`protocol.ts:647`).
- Add outage state and history to the projection (start day, affected activities, accrued cost).
- Usage by activity needs an engine projection of meter data; if none exists, that is core work.
- Extend `TurnResultView` with receipts for outage, refuel and export (kWh, tariff, credit) or persist them in the inbox.

## Accessibility

- Keyboard path from the Utilities card to outage actions and the usage table.
- Power state uses icon plus text (`Power: out since day 213`).
- The usage chart has a table and a summary sentence.
- Costs show units and totals.
- Reduced motion removes the outage pulse.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Power state, cost and what an outage stops are visible in one place.
- [ ] Reporting an outage and starting a generator both show consequences and costs.
- [ ] Electricity is presented as a cost with a real bill, never as income.
- [ ] The power-sale panel states the true export situation in plain language, with an action when surplus exists.
- [ ] No UI element implies a capability that does not exist.
- [ ] An outage leaves a clear trail of what was offline and for how long.

## Core dependencies (out of scope)

- Outage frequency, generator fuel cost and power-gating rules come from the power/utilities engine.
- Electricity prices come from the input market catalog.
- Automation power dependencies come from the automation systems.
- Net-metering tariff and credit policy are engine/catalog values; the engine already registers `sell_power_export` and `settle_power_export`, so no new export path is needed, but any change to tariff or settlement is engine work.
