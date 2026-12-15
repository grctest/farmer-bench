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

- **Field picker:** fields are chosen from the farm's list by name, acreage and current crop with soil quality, never by a field id; a field under a growing crop stays listed and disabled with "growing crop - harvest first" beneath it.
- **Project choice:** solar and wind are a select or radio pair with capacity (kW), capital cost, annual payment and payback years on each option, so the comparison is on the choice itself.
- **Bounded numbers:** the conversion form is read-only engine figures with dollar and kW units; the only input is the field and the project type, and the payback is a derived, labelled figure ("6.4 years - estimate").

## Screens and panels

- **Energy hub:** project cards for each asset with type, capacity, contract term, annual payment, payback years and condition.
- **Conversion dialog:** field picker with soil and current crop, capital cost, annual payment, simple payback, decommission estimate, and a comparison row ("Cropping this field earned $X last year").
- **Project detail:** a timeline from build to contract end, payment history, cumulative revenue, remaining payback, and a decommission reserve card.
- **Payback meter:** a bar with a text label ("$48,000 of $120,000 recovered, 6.4 years to go") - never a bare progress bar without numbers.
- **Payment ticket:** annual payment, contract id, period covered and cash delta.
- **Weather note:** a small card showing today's sun or wind - with an honest label "Weather is shown for planning; this contract pays a flat annual amount" unless weather-linked pricing exists.
- **Empty state:** "No energy projects. A solar array can fit on a spare field."

## Feedback and consequences

- **Before commitment:** the full capital cost, annual payment, payback years, contract term and decommission liability.
- **After commitment:** journal line ("Solar array built on field 6: -$120,000 capital, $14,000/year for 20 years"), the field leaving crop rotation, and the payback meter.
- **Warnings:** "The decommission liability exceeds the remaining contract payments", "This field is your best corn ground".
- **Never hide:** the decommission liability or the flat nature of the payment.
- **In-dialog receipt:** the build confirmation keeps its result in the dialog - the seal, capital spent, annual payment, contract term, decommission liability and payback as money lines - with "View project" and "Build another".
- **Deal visible before commitment:** capital, annual payment, payback, contract term, decommission liability, cash after and the lost crop income are together on the Review step, so the commitment is legible before the field is converted.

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
- Keyboard: the field picker, project options, Review and the project card's decommission action are reachable in order; Escape closes the conversion dialog and returns focus to the Diversify card.
- At 360 px the comparison row and the contract terms stack in one column with no horizontal overflow; kW and dollar figures use tabular numerals and the timeline scrolls vertically only.

## Player mental model and learnability

- **Prerequisites:** the student can read a field card and understands a field can grow a crop or hold an asset, and that net worth includes assets and liabilities.
- **Likely misconception:** the weather drives the cheque. Unless weather-linked pricing exists, the contract pays a flat annual amount, and the weather card must say so alongside the sun or wind icon.
- **First success:** convert a spare field into a tiny solar array, see the payback meter start, and receive the first annual payment in the inbox.
- **Teaching order:** compare crop income with energy income, read the contract terms, convert, track payback, then meet the decommission reserve.
- **Safe practice:** the first array is small, guided and placed on a low-value field, with the payback shown before confirmation.

## Usability risks

- **Converting the best crop ground for a thin contract** - prevention: the conversion dialog shows "Cropping this field earned $X last year" beside the energy payment; recovery: a cancel keeps the field unchanged.
- **Forgetting the decommission liability** - prevention: the liability is on the conversion dialog and the project detail's reserve card; recovery: the end-of-life card names the amount and the cash position.
- **Expecting weather to move revenue** - prevention: the weather note is labeled planning-only; recovery: the contract card restates the flat payment whenever it is opened.
- **Thinking payback is profit** - prevention: the payback meter is labeled as capital recovery, not net income; recovery: the project detail shows cumulative revenue against capital.
- **A disabled field with no visible reason** - prevention: a field under a crop shows "growing crop - harvest first" under its row, tied by `aria-describedby`; recovery: the row links to the field's harvest action.
- **The decommission liability read as zero until the end** - prevention: the reserve card is on the conversion form and the project detail from day one, with the amount and "not yet due"; recovery: the end-of-life card sets it against cash.
- **An estimate dressed as settled** - prevention: payback and annual payment are marked as estimates until the first payment posts; recovery: the payment ticket reconciles the actual amount to the estimate.

## Emotional experience and pacing

- **Before:** sensible optimism about turning a spare corner into steady income.
- **During:** calm satisfaction as the payback meter fills year by year.
- **After:** security from the contract, then a sober moment at the decommission reserve.
- **Peak and ending:** the first annual payment is the peak; the end-of-life decommission decision is the ending. Remove any feeling that the array is free money.

## Juice and feedback moments

- **Build confirm** (level 2): the array assembles on the field tile while the payback meter zeroes in; reduced motion: instant tile with the payback number; sound: soft electrical hum, opt-in.
- **Annual payment** (level 2): the inbox ticket opens and cash counts up by the contract amount; reduced motion: final amount with the contract period highlighted; sound: none.
- **Payback milestone** (level 3): the meter crosses 100% once with a "capital recovered" badge; reduced motion: badge appears without the sweep; sound: single chime, opt-in.
- **Decommission due** (level 2): the reserve card turns amber and shows the amount against cash; reduced motion: static card; sound: none.

## Open questions

- Should the game allow converting prime ground at all, or warn harder when soil is best-in-class?
- Is a flat contract boring after two payments, or is the payback meter enough to sustain interest?
- How should the decommission liability be shown in net worth so students grasp it without alarm?

## Acceptance criteria

- [ ] A student can compare crop income and energy income before converting a field.
- [ ] Conversion shows capital, annual payment, payback and decommission liability before confirmation.
- [ ] Annual payments land in cash on the stated dates.
- [ ] The decommission liability is visible in net worth and is settled at end of life.
- [ ] The UI does not imply weather changes revenue when the contract is flat.
- [ ] The project card tracks cumulative revenue against capital.
- [ ] A failed build leaves the farm unchanged.
- [ ] No field id, contract id, tool name or JSON appears on the energy hub, the conversion dialog or the payment ticket.
- [ ] Capital, annual payment, payback and decommission are dollar/kW-labelled, bounded by the catalog, and marked as estimates until settled.
- [ ] The conversion Review shows cash after and the lost crop income beside the energy income.
- [ ] The build ends in an in-dialog receipt that reconciles capital, contract and liability, with "View project".
- [ ] The conversion flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Energy capital costs, annual revenue, contract terms and decommission amounts are engine/catalog values.
- Weather-linked generation would require engine work connecting daily radiation/wind to settlement; the UX only shows weather honestly.
- Field conversion and energy-asset state come from the diversification engine.
- NAV treatment of energy assets and liabilities comes from scoring.
