# Flowering-heat-shatter farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/12-flowering-heat-shatter-farmer.md`. Focus: the Guided Farm experience of heat at anthesis cutting grain set and late dryness shaking grain loose before harvest.

## Player fantasy

You are steering a wheat crop through its most fragile fortnight. Flowering is a narrow door: a hot afternoon while the heads are shedding pollen can cost you a fifth of the grain, and a dry finish can rattle more out of the head before the combine arrives. You want to see the flowering date coming, read the heat outlook while there is still a decision, and harvest in time - like a grower who pins the calendar to the weather.

## Goals

- **See the vulnerable stage coming:** the predicted anthesis date from GDD, not a calendar guess, with the heat and dryness outlook beside it.
- **Weigh the planting steer:** a date change moves anthesis, and the preview shows whether it lands in or out of a hot window - with honest uncertainty, never a promise.
- **Understand the two separate losses:** heat at flowering cuts grain set; late dryness shatters ripe grain. They have different causes, different remedies and different receipts.
- **Act while it matters:** irrigate if you can, prioritize the harvest window, or accept a reduced stand - each with its cost shown.
- **Reconcile honestly:** harvest and the sale ticket show what grain set survived and what shattered, attributed to the event, so the lesson survives to next year.
- **Never overclaim:** if the engine cannot produce a counterfactual planting, the recap says what happened and stops.

## Where it appears

- **Guided Farm:** the Crop desk "Flowering watch" card, the anthesis marker on the stage ladder, the heat/shatter alert cards, the planting preview's anthesis date, and the harvest summary.
- **Manual:** the field-status and climate forms with the stage and heat outlook - brief.
- **AI cockpit:** the field view with the stage, the heat read and the harvest-outlook read, and the deltas each produced - brief.

## Core loop

1. **Notice** the anthesis estimate on the stage ladder and the heat outlook on the flowering card.
2. **Choose** whether to change anything: shift the planting next time, irrigate this field now, or prioritize harvest.
3. **Confirm** the decision with its cost and its expected effect labeled as an estimate.
4. **See** the event land: the hot day at flowering, the grain-set loss line, or the shatter warning as the crop dries.
5. **Harvest** and read the reconciled summary, then carry the lesson into the next planting window.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the flowering watch | Crop desk > field | Field | Anthesis estimate, heat outlook, dryness index, shatter risk |
| Preview a planting date | Plant dialog | Crop, field, date | Shifted anthesis date and whether it lands in the current heat outlook, as an estimate |
| Irrigate at flowering | Flowering card > Irrigate | Field, water source | Reduces heat-at-flowering exposure; cost and water charge previewed |
| Prioritize harvest | Harvest card | Field, machine, operator | Brings the harvest forward; shows shatter exposure saved versus yield not yet filled |
| Harvest | Crop desk > Harvest | Field, machine | Final bushels with the heat and shatter attribution |
| Sell | Granary > Sale | Lot | Sale ticket at the settled grade |

- **Sale ticket controls:** the lot is a picker showing grade and bushels, the sale window is a bounded choice, and the quote is shown as settled - never a typed id or an editable price.

## Screens and panels

- **Flowering watch card:** anthesis estimate with a date range, not a single date; a heat outlook strip for the next 7 days with each day's band; the dryness index; and a shatter risk meter that only appears once the crop is drying.
- **Stage ladder with anthesis marker:** the flowering stage highlighted, with "estimated" on its date.
- **Planting preview:** a small timeline showing sow -> anthesis -> harvest for the chosen date, with the hot window shaded when one is forecast.
- **Heat alert card:** the hot day, the grain-set loss that followed as a percent and bushels, and the two honest options (irrigate, or accept and harvest).
- **Shatter card:** the dryness level, the standing bushels at risk, and a harvest-priority verb with its trade-off.
- **Harvest summary:** grain set, heat-attributed loss, shatter-attributed loss, final bushels and grade, each on its own line.
- **Empty state:** "No flowering yet. The heat watch opens when the crop reaches stem extension." 

## Feedback and consequences

- **Before commitment:** the anthesis date is labeled an estimate with a range; irrigation shows cost, water use and the expected reduction in heat exposure labeled as an estimate; harvest priority shows shatter saved against unfilled grain.
- **After commitment:** the event journal line names the field, the date, the maximum temperature and the factor applied; the harvest summary repeats it.
- **Warnings:** heat forecast across anthesis, shatter risk rising, and harvest window closing before the crop is fully dry.
- **Never hide:** that the heat loss factor is stage-specific, that anthesis is an estimate, that shatter depends on dryness rather than heat, and that a plant date change next season is a different decision from this season's.

- **In-dialog receipt:** irrigation and harvest priority each end with a receipt pairing cost with the expected effect ("$140 and 40 mm for an estimated 9% less heat exposure"), kept beside the accepted estimate until dismissed; the harvest summary is the final receipt.

## Progression and unlocks

- **New player:** the stage ladder and the anthesis estimate; the first heat alert teaches the grain-set loss with a single number.
- **Early:** the planting preview shows anthesis shift; the shatter meter appears only when a crop first dries down.
- **Mid game:** irrigation at flowering, harvest prioritization, and the two-loss breakdown at harvest.
- **Later:** comparing planting windows by settled result across seasons.
- **Deliberately withheld:** the exact heat thresholds until the first event, then shown on the card with a one-line explanation.

## Failure and recovery

- "Heat during flowering reduced grain set by 18%. You can irrigate before the next hot day or accept the loss." -> both verbs stay on the card.
- "Shatter risk is high: 3 more dry days are forecast before your planned harvest." -> the harvest card offers the earlier window.
- "No hot day is forecast in the next 7 days, but beyond that the outlook is uncertain." -> the honest uncertainty label, not a fake certainty.
- "Anthesis estimate unavailable: the stage projection did not publish for this field." -> an honest unavailable state and the next read that will.
- Every refusal stays in the journal with the reason and the enabling action.

## Workers and automation

- Harvest-priority orders show the machine, operator and the window they claim, and queue behind other harvests with a visible order.
- An automation may suggest the irrigation or the harvest window, but it shows the estimated effect and never commits on its own.
- If a machine is unavailable, the card says so and shows the next window rather than dropping the shatter warning.

## Accessibility and comfort

- Keyboard path: stage ladder -> flowering card -> irrigate or harvest dialog -> confirm -> harvest summary.
- Temperature, losses and bushels use units and tabular figures; estimates are visually distinct from settled values.
- Heat and shatter severities use icon + text, never color alone; the heat strip has a text description per day.
- Reduced motion: the grain-set loss count snaps to its value; the heat strip does not animate.
- Plain 8th-grade copy; "anthesis" is explained as "flowering" on first use.

- At 360 px the flowering watch card keeps the anthesis range and heat strip in one column, and the two-loss harvest lines stack with no horizontal overflow; irrigate and harvest buttons are 44 px targets.
- Axe clean with the flowering card and the irrigate dialog open; the anthesis range's accessible name includes "estimated", and the heat strip has a text line per day rather than colour alone.

## Player mental model and learnability

- **Prerequisites:** the student knows weather can hurt a crop at different times and that harvest timing matters.
- **Likely misconception:** that heat and dryness are the same problem, or that a later harvest is always a bigger one. The two cards are kept separate and the harvest trade-off is shown as a pair.
- **First success:** reading the anthesis estimate and moving a planting date in the preview to see the hot window slide off the flowering date.
- **Teaching order:** stage and anthesis -> heat at flowering -> grain-set loss -> late dryness -> shatter -> harvest trade-off -> reconciliation.
- **Safe practice:** the preview is free to change; practice mode lets the player watch a heat event with no cash consequence.

## Usability risks

- **The anthesis date is read as exact** - prevention: always show it as a range with "estimated"; recovery: the stage ladder shows the actual stage when it arrives.
- **Heat loss and shatter loss are conflated** - prevention: separate cards, separate receipt lines at harvest; recovery: the harvest summary attributes each.
- **A planting-date fix is expected to rescue this season** - prevention: the preview says "next season" when the crop is already emerged; recovery: this season's cards offer irrigate or harvest.
- **Irrigation is assumed free** - prevention: the dialog shows cost and water charge before confirming; recovery: the ledger receipt.

- **A disabled Irrigate with no visible reason** - prevention: with no water right left the button stays with "no water left - next allocation day 5"; recovery: the harvest-priority path remains offered.
- **A missing shatter figure read as no risk** - prevention: "shatter estimate unavailable" on the meter; recovery: the harvest summary reports what settled.

## Emotional experience and pacing

- **Before:** focused anticipation - the crop is healthy and the clock is running.
- **During:** a squeeze of tension when the heat outlook turns red across the anthesis estimate, then relief or resolve once the decision is made.
- **After:** fairness - either "I irrigated and it helped" or "I accepted the loss and understood why" - both legible.
- **Peak and ending:** the peak is the hot day landing on or near flowering; the ending is the harvest summary. Remove dread: no flashing red, no implied inevitability.

## Juice and feedback moments

- **Anthesis estimate tightens** (level 1): the date range narrows as GDD accrues and the marker eases to it; reduced motion: final range only; sound: none.
- **Heat day lands at flowering** (level 2): the hot day chip fills, the grain-set meter drops to its settled value, and one journal line appears; reduced motion: 150 ms highlight on the meter; sound: one low warm tone, opt-in.
- **Harvest reconciliation** (level 2): the heat and shatter lines on the summary settle one after the other; reduced motion: both appear at once; sound: none.
- **Shatter warning** (level 1): the meter crosses into risk with a text label, not an alarm.

## Open questions

- Is a range on the anthesis date understandable without a stats lesson, or does a single date with an "estimate" label teach better?
- Should the heat alert interrupt the day, or wait for the next planning moment?
- Can a player learn the heat-versus-shatter distinction from the cards alone, or does it need a short guided walkthrough?
- Is there enough settled data for a season recap to compare planting windows honestly?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The anthesis estimate is shown as a range labeled as an estimate, never as a single certain date.
- [ ] Heat at flowering and late-dryness shatter appear as separate losses with separate causes and remedies.
- [ ] The harvest summary attributes each loss to its event and reconciles against final bushels and grade.
- [ ] Irrigation and harvest priority show cost and expected effect before confirmation.
- [ ] Forecast heat is presented with uncertainty, and an unavailable stage projection shows an honest unavailable state.

- [ ] No raw tool name, JSON or field id appears on the flowering card, harvest summary or sale ticket; fields, machines and lots are named.
- [ ] Anthesis is a labelled range, temperatures °C, losses percent and bushels, and every estimate is visually distinct from settled values.
- [ ] Irrigation and harvest priority show cost and expected effect before Confirm, and each ends in a receipt.
- [ ] A disabled action states its reason, and Escape closes each dialog back to the card.
- [ ] A test names the behaviour: a hot day at flowering posts grain-set loss and late dryness posts shatter, each attributed separately at harvest.

## Core dependencies (out of scope)

- Flowering stage identification, the stage-specific heat factor and the shatter curve are engine calibration; the UI displays them and never recomputes them.
- Whether anthesis heat kill is applied to the stand and carried to harvest is engine behavior; the UI reports the settled result.
- Grain heat thresholds and whether they are reachable on a given seed are engine and calibration questions; the UI must not invent a heat event to make the lesson land.
- Harvest yield and grade settlement remain engine authority; the UI attributes, it does not calculate.
