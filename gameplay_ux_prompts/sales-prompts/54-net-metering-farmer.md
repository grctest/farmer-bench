# Net metering and grid power - gameplay UX prompt

> Adapted from `prompts/sales-prompts/54-net-metering-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Keep the farm's lights on. Watch the power draw, pay the bill, handle an outage - and when you wonder whether surplus power can be sold back to the grid, get a straight answer instead of a fake button.

## Goals

- Make electricity a visible operating cost with usage, price and an outage history.
- Show power availability as a real constraint on irrigation, processing and automation.
- Let the player report and recover from a grid outage with consequences and costs.
- Be honest about the absence of an export/credit path: if power can only be bought, say so clearly and point at what does earn money.
- Avoid implying net metering exists when it does not.

## Where it appears

- **Guided Farm:** a "Utilities" card with power status and this month's electricity cost; an outage alert; the electricity line in the expense breakdown; a "Can I sell power?" help card.
- **Manual:** Farm > Utilities, and Finance > Expenses.
- **AI cockpit:** a utilities view showing the model's power checks, outage handling and any attempted export.

## Core loop

1. **Notice** the Utilities card: power available, current draw and cost trend.
2. **Check** what is running: irrigation, processing, automation.
3. **React** to an outage: report it, see what stops, start a generator or wait.
4. **Pay** the electricity bill as a normal operating cost.
5. **Search** for a sell-power path; if none exists, read the honest explainer.
6. **Plan** around the cost: run big loads when the price is lower or when power is available.
7. **Recheck** after the outage clears.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View utilities | Utilities card | - | Power state, draw, cost, outage history |
| Report an outage | Utilities card | Outage type, affected asset | Posts the report, shows what is offline |
| Start generator | Utilities card | Generator | Restores power at a fuel cost |
| Buy electricity | Input market | kWh | Adds power or pays the bill |
| Review usage | Utilities > Usage | Period | Usage chart and cost by activity |
| Look for export | Utilities > "Sell power" | - | Honest empty state explaining there is no grid-export market |

## Screens and panels

- **Utilities card:** power available badge (on / outage / partial), current draw, monthly cost and a generator status.
- **Usage panel:** a bar or line chart by day and by activity (irrigation, processing, dairy, household) with a table alternative and a text summary.
- **Outage card:** what is offline, since when, the cost of waiting, and actions "Report", "Start generator", "Wait".
- **Electricity bill:** usage, rate, fixed fee and total, with a link to the input market.
- **Sell-power empty state:** "Electricity is a purchased input on this farm. There is no grid-export or net-metering market yet. To earn from power, look at a solar/wind contract or a biogas digester." with links to those screens.
- **Empty state:** "No utility problems today."

## Feedback and consequences

- **Before commitment:** the cost of running a generator, the price of electricity and what an outage would stop.
- **After commitment:** journal lines ("Electricity bill: 4,200 kWh, -$504", "Outage reported on the irrigator: pump offline 2 days, -$X yield risk").
- **Warnings:** "Irrigation is offline during this outage", "Generator fuel costs $X/day".
- **Never hide:** that there is no export revenue, or the cost of an outage.

## Progression and unlocks

- **New player:** electricity is a simple bill; the first outage is a guided event with a generator.
- **Mid game:** power gates on irrigation and processing; the usage breakdown appears.
- **Later:** automation and cold storage add load; generator maintenance matters.
- **AI cockpit:** the utilities view unlocks after the player uses AI mode.

## Failure and recovery

- "Power is out and no generator is running. Irrigation is stopped." -> "Start generator" or "Wait for repair".
- "The generator is out of fuel." -> "Refuel" with the cost.
- "There is no way to sell power back to the grid." -> the explainer with links, never a disabled mystery button.
- An outage stays on the card until cleared, with the total cost accrued.

## Workers and automation

- Generator operation and repair are work orders; the crew panel shows the assignment.
- Automation that depends on power shows "paused - no power" on its card.
- AI mode: the cockpit shows how the model handled the outage and whether it tried an unavailable export.

## Accessibility and comfort

- Keyboard path from the utilities card to the outage actions and the usage table.
- Power state uses icon + text ("Power: on", "Power: out since day 213").
- The usage chart has a table and a summary sentence.
- Costs show units and totals.
- Reduced motion removes the outage pulse.

## Acceptance criteria

- [ ] A student can see the power state, the cost and what an outage stops.
- [ ] Reporting an outage and starting a generator both have visible consequences and costs.
- [ ] Electricity is presented as a cost with a real bill, never as an income.
- [ ] The absence of a grid-export path is explained in plain language with alternatives.
- [ ] No UI element implies the farm can sell power when it cannot.
- [ ] The usage panel attributes cost to activities.
- [ ] An outage leaves a clear trail of what was offline and for how long.

## Core dependencies (out of scope)

- Grid-export/net-metering settlement, an export tariff or credit path would be engine and catalog work; there is no such path in the core today.
- Outage frequency, generator fuel cost and power gating rules come from the power/utilities engine.
- Electricity prices come from the input market catalog.
- Automation power dependencies come from the automation systems.
