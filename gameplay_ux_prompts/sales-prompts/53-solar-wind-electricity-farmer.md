# Solar and wind electricity - gameplay UX prompt

> Adapted from `prompts/sales-prompts/53-solar-wind-electricity-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Turn a quiet corner of the farm into a small power station: a solar array or a wind turbine, a long contract, a steady cheque every year, and a decommissioning bill waiting at the end. You check the sky, but the contract pays the same either way.

## Goals

- Let the player build an energy asset on a field with a clear capital cost, contract terms and annual revenue.
- Be honest about what drives revenue: a flat contracted payment, not the weather, unless the core links generation to weather.
- Show payback: years to recover the capital, cumulative revenue and remaining contract term.
- Carry the decommission liability as a real future obligation, visible in net worth and settled at end of life.
- Make it a diversification decision: compare the energy income with cropping the same field.

## Where it appears

- **Guided Farm:** an "Energy" card under Diversify; a field action "Convert to energy"; a project card with payback; an annual payment in the inbox; a decommission reserve line.
- **Manual:** Diversify > Energy, and the field detail.
- **AI cockpit:** an energy view showing the model's conversion, contract and revenue.

## Core loop

1. **Notice** the energy option and its available fields.
2. **Compare** the field's crop income with the energy contract income and capital cost.
3. **Convert** a field with a confirmation showing capital, annual revenue, contract term and decommission liability.
4. **Watch** the project card: payback meter, payments received, remaining term.
5. **Receive** the annual payment in the inbox and see it posted to cash.
6. **Plan** the end of life: decommission cost versus remaining cash.
7. **Decide** whether to expand to a second array or turbine.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View energy options | Diversify card | - | Solar / wind projects with costs and terms |
| Compare field use | Conversion dialog | Field, crop | Crop income versus energy income side by side |
| Convert field | Field detail or Diversify | Field, project type | Field leaves cropping, energy asset created, capital posted |
| View contract | Project card | - | Annual payment, term, payment dates |
| Collect payment | Inbox | - | Cash posted on the payment day |
| Decommission | Project card at end of life | - | Debits the decommission liability, removes the asset |

## Screens and panels

- **Energy hub:** project cards for each asset with type, capacity, contract term, annual payment, payback years and condition.
- **Conversion dialog:** field picker with soil and current crop, capital cost, annual payment, simple payback, decommission estimate, and a comparison row ("Cropping this field earned $X last year").
- **Project detail:** a timeline from build to contract end, payment history, cumulative revenue, remaining payback, and a decommission reserve card.
- **Payment ticket:** annual payment, contract id, period covered and cash delta.
- **Weather note:** a small card showing today's sun or wind - with an honest label "Weather is shown for planning; this contract pays a flat annual amount" unless weather-linked pricing exists.
- **Empty state:** "No energy projects. A solar array can fit on a spare field."

## Feedback and consequences

- **Before commitment:** the full capital cost, annual payment, payback years, contract term and decommission liability.
- **After commitment:** journal line ("Solar array built on field 6: -$120,000 capital, $14,000/year for 20 years"), the field leaving crop rotation, and the payback meter.
- **Warnings:** "The decommission liability exceeds the remaining contract payments", "This field is your best corn ground".
- **Never hide:** the decommission liability or the flat nature of the payment.

## Progression and unlocks

- **New player:** the energy option is introduced after the first profitable harvest, with a tiny array and a clear payback.
- **Mid game:** wind versus solar, field choice and contract terms.
- **Later:** multiple projects, contract renewal and end-of-life decisions.
- **AI cockpit:** the energy view unlocks after the player uses AI mode.

## Failure and recovery

- "You cannot afford this project." -> shows cash and the smaller option.
- "This field is under a growing crop." -> "Harvest first" or "Choose another field".
- "The contract has ended; decommission is due." -> "Pay decommission" with the amount.
- A failed build leaves the field and cash unchanged with a reason.

## Workers and automation

- Construction is a work order with a crew and duration; the project card shows the build progress.
- AI mode: the cockpit shows the model's field choice and whether it considered the decommission liability.

## Accessibility and comfort

- Keyboard path from the Diversify card to conversion to project detail.
- Payback is text ("6.4 years") plus a meter.
- The weather note is labeled as planning information, not a revenue driver.
- Money is tabular; capacity shows kW and acres.
- Reduced motion removes the turbine spin.

## Acceptance criteria

- [ ] A student can compare crop income and energy income before converting a field.
- [ ] Conversion shows capital, annual payment, payback and decommission liability before confirmation.
- [ ] Annual payments land in cash on the stated dates.
- [ ] The decommission liability is visible in net worth and is settled at end of life.
- [ ] The UI does not imply weather changes revenue when the contract is flat.
- [ ] The project card tracks cumulative revenue against capital.
- [ ] A failed build leaves the farm unchanged.

## Core dependencies (out of scope)

- Energy capital costs, annual revenue, contract terms and decommission amounts are engine/catalog values.
- Weather-linked generation would require engine work connecting daily radiation/wind to settlement; the UX only shows weather honestly.
- Field conversion and energy-asset state come from the diversification engine.
- NAV treatment of energy assets and liabilities comes from scoring.
