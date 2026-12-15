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

- **Outage form:** outage type is a select of the known kinds and the affected asset is a picker over the farm's powered assets, never typed ids; the report button reads "Report outage" and shows nothing is charged for reporting.
- **Generator choice:** generators are listed by name with fuel level and cost per day on each row; an empty-fuel generator is disabled with "out of fuel - refuel first" written beneath it.
- **Bounded quantities:** when electricity is bought, kWh is a whole-number field with a unit chip, min/max from the market and the cost updating live; the bill's rate and fixed fee are read-only engine figures.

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
- **In-dialog receipt:** starting the generator ends in a receipt - the seal, "Power restored", fuel spent as a money line and the daily cost - with "View utilities", so the outage work does not vanish into a badge flip.
- **Deal visible before commitment:** before starting the generator, the dialog shows the daily fuel cost, the estimated wait for repair, the activities offline and cash after, so the choice between paying and waiting is legible.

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
- Keyboard: the Utilities card, the outage actions, the generator rows and the usage table are reachable in order; Escape closes the outage sheet and returns focus to the Utilities card.
- At 360 px the usage chart collapses to its table and summary sentence with no horizontal overflow; the outage action buttons keep 44 px targets and the kWh/dollar figures use tabular numerals.

## Player mental model and learnability

- **Prerequisites:** the student knows electricity is something the farm buys and machines consume, and can read a monthly expense line.
- **Likely misconception:** a farm with a solar array can sell power back to the grid. There is no export path in the core, so the "Sell power" entry must open an honest explainer, never a disabled mystery button.
- **First success:** handle one guided outage by starting the generator and seeing the irrigator come back online with its fuel cost posted.
- **Teaching order:** read the Utilities card, see what an outage stops, start a generator, pay a bill, then read the no-export explainer.
- **Safe practice:** the first outage is a guided event with a working generator, so no crop is lost while the student learns.

## Usability risks

- **Hunting for a sell-power button that does not exist** - prevention: the Utilities card offers "Can I sell power?" as a help card that leads to the explainer; recovery: the explainer links to the solar/wind and biogas screens that do earn.
- **Ignoring an outage while irrigation is stopped** - prevention: the outage card names each offline activity and the accruing cost; recovery: "Start generator" or "Wait for repair" both stay on the card until cleared.
- **Running the generator dry** - prevention: the generator row shows fuel level and daily cost; recovery: "Refuel" with the price before the outage worsens.
- **Reading the electricity bill as income** - prevention: the bill is styled as an expense with a negative sign; recovery: the expense breakdown shows the line in place.
- **A disabled generator with no visible reason** - prevention: an empty-fuel row says "out of fuel - refuel first" in text, not only in a tooltip; recovery: a "Refuel" button with the price sits on the same row.
- **The outage cost read as zero while it accrues** - prevention: the outage card shows "cost so far" as a running figure, not a blank until cleared; recovery: the cleared summary reconciles the final cost to the running one.
- **The no-export explainer read as a bug** - prevention: it is a designed card titled "Can I sell power?", never a disabled button; recovery: it links to solar/wind and biogas, which do earn.

## Emotional experience and pacing

- **Before:** mild worry when a utility problem appears.
- **During:** focused triage - what is offline, what does waiting cost, is the generator worth it.
- **After:** relief when the power returns, and a clear sense that the farm buys power, not sells it.
- **Peak and ending:** the moment power returns to the irrigator is the peak; the paid bill with its usage line is the ending. Remove the frustration of a dead-end search.

## Juice and feedback moments

- **Outage alert** (level 1): the Utilities card shows an icon and text ("Power: out since day 213") with the offline list; reduced motion: same; sound: none.
- **Generator start** (level 2): the power badge flips from out to on and the irrigator icon resumes; reduced motion: instant badge change; sound: engine rumble, opt-in.
- **Bill paid** (level 1): the expense line posts with kWh and dollars; reduced motion: same; sound: none.
- **No-export explainer** (level 0): a plain card with the alternatives, no animation; reduced motion: same; sound: none.

## Open questions

- Is "no net metering" a gap the game should eventually fill, or a deliberate part of the teaching?
- How much outage pain is fair before a new student learns to keep the generator fueled?
- Should power price vary by time of day to make load planning meaningful?

## Acceptance criteria

- [ ] A student can see the power state, the cost and what an outage stops.
- [ ] Reporting an outage and starting a generator both have visible consequences and costs.
- [ ] Electricity is presented as a cost with a real bill, never as an income.
- [ ] The absence of a grid-export path is explained in plain language with alternatives.
- [ ] No UI element implies the farm can sell power when it cannot.
- [ ] The usage panel attributes cost to activities.
- [ ] An outage leaves a clear trail of what was offline and for how long.
- [ ] No outage id, asset id, tool name or JSON appears on the Utilities card, the outage sheet or the explainer; the asset is chosen from a picker.
- [ ] The kWh field is bounded, unit-labelled and shows the cost live; the bill's rate, fee and total are labelled engine figures.
- [ ] The generator start shows daily cost, offline activities and cash after before it is confirmed.
- [ ] The generator start ends in an in-dialog receipt with the fuel line and "View utilities".
- [ ] The no-export state is reached from a help card, never a disabled mystery button, and axe reports nothing serious on it.
- [ ] The utilities flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Grid-export/net-metering settlement, an export tariff or credit path would be engine and catalog work; there is no such path in the core today.
- Outage frequency, generator fuel cost and power gating rules come from the power/utilities engine.
- Electricity prices come from the input market catalog.
- Automation power dependencies come from the automation systems.
