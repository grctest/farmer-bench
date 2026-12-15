# Ration-and-FCR farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/49-ration-fcr-farmer.md`. Focus: the Guided Farm experience of a feed-efficiency enterprise - phased rations, heat-adjusted intake, bunk discipline and transition penalties.

## Player fantasy

You are the person who reads the feed sack like a balance sheet. Your herd does not need to be bigger; it needs to turn every kilogram into more kilograms. You build a mix, watch what the animals actually eat, adjust for a hot week, keep the bunk from emptying and switching rations at the wrong moment. You want to feel the quiet craft of efficiency - a ration that fits, a herd that holds condition, a feed bill that buys gain instead of waste - and to see, honestly, which part of the gain came from your choices.

## Goals

- **Read the herd**: phase, weight, condition, feed and water cover, reserve days, winter ration, and the next feeding action.
- **Build the mix**: acquire feed lots, mix a TMR from at least two lots, and set phase, quantity, transition days and bunk space with the cost in view.
- **Adjust for weather**: size water for the heat, handle frozen troughs, and repair a failed water system.
- **Deliver discipline**: feed integer kilograms from a real lot, watch allocation across the herd, hunger and thirst tiers, sorting waste and the switch penalty.
- **Follow growth**: compare the growth curve with persisted weight and condition after the herd tick.
- **Catch hazards**: moldy feed, mineral deficiency, copper toxicity, treatment and withdrawal.
- **Judge the margin**: reconcile feed, loss, treatment, mortality and sale value across a season and a second cycle.

## Where it appears

- **Guided Farm:** a Cattle card and a Feed Desk screen with Herd, Mix, Water, Deliver, Growth, Hazards and History tabs; a bunk gauge; a feed-lot shelf; suggestion cards ("Bunk is short - the pen is sorting feed"); journal lines and inbox results.
- **Manual:** the livestock and inputs tool groups (`get_herd_status`, `manage_livestock`, `mix_tmr`, `get_winter_ration`) with herd, lot and component pickers - brief here.
- **AI cockpit:** a herd view of ration calls, intake deltas, reserve changes and rejected-call codes - brief here.

## Core loop

1. **Notice** the Feed Desk card: phase, reserve days, bunk score, water, heat index, any hazard.
2. **Choose** one action: buy feed, mix, feed, water, minerals, treat, repair.
3. **Confirm** after a preview that names kg, lots consumed, cost, transition effect and expected gain.
4. **See** the result: the bunk and reserve gauges, the herd weight and condition, the journal line, cash.
5. **Plan** the next feed or the next phase change on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect herd | Feed Desk > Herd | Herd | Phase needs, weight, condition, reserves, growth curve |
| Buy feed | Shop > Inputs or Feed Desk > Shelf | Ingredient, kg | Adds a lot to inventory at the current price |
| Mix TMR | Feed Desk > Mix | At least two feed lots | Creates a TMR ration lot with components |
| Feed | Feed Desk > Deliver | Components or ration id, kg, phase, transition days, bunk cm/head | Draws the lots and feeds the herd |
| Water | Feed Desk > Water | Fill, test, treat, thaw, repair, trough spaces, flow | Sets water supply; frozen or short water cuts intake |
| Minerals | Feed Desk > Hazards | Mineral mix, dose | Corrects a deficiency or risks copper toxicity |
| Treat | Feed Desk > Hazards | Animal, product | Posts cost and starts withdrawal |
| Growth | Feed Desk > Growth | Herd | Compares the curve with persisted weight and condition |

- **Mix TMR:** each component is a lot picker with kg on hand and price per kg; shares are bounded percentages that must total 100% with the remainder shown, and the default split comes from the current ration.
- **Feed:** kilograms is a bounded whole number (0 to what the lots hold), defaulted from the phase need and bunk space; phase is a picker, transition days are bounded 0-21, and bunk cm/head is bounded by the bunk's measured space.
- **Water:** flow and trough spaces are bounded numbers with units; fill, test, treat, thaw and repair are chosen from the card, never typed.
- **Minerals and treatment:** the mineral mix and product are pickers with dose limits, toxicity notes and withdrawal on the row.

## Screens and panels

- **Herd header:** phase, average weight, body condition, feed reserve days, water reserve, bunk score, heat index, withdrawal chip.
- **Herd:** the phase need card (energy, protein, fibre), condition trend, hunger and thirst tiers, and a plain "what the herd needs today" line.
- **Mix:** a ration builder with the available lots, component shares, an adequacy meter, and a warning when a component is missing; the TMR lot appears in the shelf with its cost.
- **Water:** trough count, flow, temperature, frozen fraction, and repair actions for a failed system.
- **Deliver:** kilograms, the lot it will draw from, bunk cm/head, transition days, and a preview of the switch penalty.
- **Growth:** the growth curve with the persisted point, phase bands and projected finish; a note when the projection is an estimate.
- **Hazards:** mold risk, mineral deficiency, copper toxicity, treatment records and withdrawal.
- **History:** every feed, switch, water event and treatment as a filterable table.
- **Empty state:** "No feed on hand. Buy an ingredient lot and mix a TMR before the herd can be fed."

## Feedback and consequences

- **Before commitment:** kg and lot consumed, cost, bunk adequacy, heat-adjusted intake, switch penalty in days and expected gain, water shortfall.
- **After commitment:** journal in plain language ("Fed 1,200 kg TMR (corn silage 60%, hay 30%, mineral 10%); bunk 92%; 7-day transition from the old mix"), inbox with a link to the herd, cash and inventory deltas.
- **Warnings:** reserve below 3 days, bunk short, heat stress, frozen water, mold risk, mineral deficiency, copper toxicity, withdrawal.
- **Never hide:** which lot was consumed, the switch penalty, whether a hazard was actually assessed for this ingredient, or the difference between a projected and a settled weight.
- **In-dialog receipt:** every feed, mix and water repair ends on a receipt - the lots consumed, kg, bunk adequacy, switch penalty, cost and herd response - with a "Feed another".
- **Deal visible before commitment:** the Deliver dialog puts kg, lots consumed, cost, bunk discount, switch penalty and expected gain side by side; the receipt repeats them, so a projection is never mistaken for a settled weight.

## Progression and unlocks

- **New player:** "Buy feed" -> "Mix a two-component TMR" -> "Feed the herd".
- **Mid game:** phase rations, bunk management, water sizing, growth tracking.
- **Later:** least-cost formulation, multiple pens, mineral balancing, hazard response.
- **Daily shape:** the bunk is the heartbeat - feed, observe, adjust - and the weekly summary is where the efficiency lesson lands.

## Failure and recovery

- "This feed call would consume more of the lot than exists." -> the preview shows available kg and suggests a smaller quantity or another lot.
- "The ration is missing a mineral component." -> Add mineral mix.
- "The water trough is frozen. Intake is down." -> Thaw or repair.
- "The herd is on a 7-day transition; another switch would restart it." -> View transition.
- "This lot has a mold hazard. Feeding it will hurt health." -> the hazard card shows the verdict and the alternative lot.
- "No hazard assessment exists for this ingredient." -> the card says "Not assessed" rather than "Safe".
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Feeding, water checks and bunk reading are work orders; the crew panel shows who is assigned and what is skipped.
- The mixer wagon and water system are machines with condition and power; a failed system has a repair path.
- The plan queue stages "buy, mix, transition, feed, weigh" and shows what each step waits on.

## Accessibility and comfort

- Full keyboard path: map -> Feed Desk -> tab -> dialog -> confirm; focus trapped and restored.
- No color-only hazard or adequacy: each has a number, an icon and a word.
- Units everywhere: "kg", "cm/head", "L/min", "days reserve", "MJ", "% CP", "ppm copper".
- The growth curve, condition trend and intake chart have text summaries and table toggles.
- Reduced motion removes the bunk fill animation; the numbers are final.
- 8th-grade copy; TMR, FCR, bunk, phase, transition, copper toxicity and withdrawal are explained on first use.
- At 360 px the ration builder, bunk gauge and delivery preview stack without horizontal overflow; sliders and steppers keep 44 px targets, and axe reports no serious/critical violations with the feed dialog open.
- The bunk gauge's accessible name carries its number and word ("bunk 92%, good"), not a colour fill alone.

## Player mental model and learnability

- **Prerequisites:** animals need energy, protein, fibre, minerals and water; a mix must be complete; sudden changes upset rumen; a herd eats what the bunk allows.
- **Likely misconception:** a cheaper ration is always more efficient, and the herd eats everything delivered. The delivery preview must show the bunk intake discount and the switch penalty, and the growth tab must show the response flattening.
- **First success:** mixing a complete TMR and seeing the herd hold condition through a week.
- **Teaching order:** buy -> mix -> feed -> water -> read growth -> manage a transition -> handle a hazard.
- **Safe practice:** practice mode with a forgiving pen; a ration can be previewed without feeding; a switch is warned before it is confirmed.

## Usability risks

- **A switch is made without the penalty** - prevention: the switch dialog shows transition days and the expected gain dip; recovery: the history marks the switch and the recovery.
- **A delivered ration is assumed eaten** - prevention: the bunk score shows sorting and refusal; recovery: reduce quantity or raise frequency.
- **Heat is ignored** - prevention: the heat index and adjusted intake are on the header; recovery: shade, water, and a cooler feeding time.
- **A hazard is assumed safe because nothing is shown** - prevention: the hazard chip distinguishes "clear", "hazard" and "not assessed"; recovery: the lot card lists the ingredients and the assessment.
- **Trust risk - projected finish weight looks settled** - prevention: the growth chip marks projection as an estimate; recovery: the persisted weight after the tick.
- **A component is disabled with no visible reason** - prevention: the row stays listed with "no stock - order more" or "not assessed for mold"; recovery: the shelf links to buy or assess.
- **A blank hazard chip is read as safe** - prevention: three distinct states "clear", "hazard" and "not assessed"; recovery: the lot card lists the assessment and its ingredients.

## Emotional experience and pacing

- **Before:** analytical appetite - the herd as a puzzle with a feed bill.
- **During:** small, frequent adjustments; a hot week or a short bunk creates urgency.
- **After:** satisfaction when reserves hold and the margin improves; a lesson when a switch costs gain.
- **Peak and ending:** the first phase change that visibly improves FCR is the peak; the cycle close-out is the ending - show kg fed, kg gained and the margin. Remove fiddliness: the common feed should be one action, not ten.

## Juice and feedback moments

- **Feeding** (level 2): the bunk gauge fills and the reserve days settle; reduced motion: final numbers; sound: a soft auger, opt-in.
- **Phase transition complete** (level 2): the phase chip flips and the gain band updates; reduced motion: static chip; sound: none.
- **Water repaired** (level 1): the trough chip returns to normal; reduced motion: static chip; sound: a short water gurgle, opt-in.
- **Cycle close-out** (level 3): the fed-versus-gained summary appears with the margin; reduced motion: static summary; sound: one warm chime, opt-in.

## Open questions

- How much ration chemistry can a student hold - should the mix be component percentages or a "balanced / short protein" verdict?
- Is the bunk a per-pen number or a visual scene?
- Should the player ever see FCR as a single number, and does it teach or mislead?
- How do we make a quiet efficiency gain feel as rewarding as a calf being born?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Feeding shows the lots consumed, kilograms, bunk adequacy and a switch penalty when relevant.
- [ ] An incomplete ration is refused with the missing component named.
- [ ] Water shortfall or freezing is visible with its effect on intake.
- [ ] A hazard is shown as clear, hazard or not assessed - never a false safe.
- [ ] Copper toxicity and treatment withdrawal persist and block the relevant outcomes.
- [ ] The growth curve distinguishes projected from persisted weight.
- [ ] A second feeding cycle reconciles feed cost and gain.
- [ ] Lots, phases and mineral mixes are pickers; no raw lot id or tool name appears on the Feed Desk.
- [ ] kg, shares, transition days and bunk space are bounded and unit-labelled, with defaults taken from the herd state.
- [ ] The delivery preview shows lots consumed, bunk discount, switch penalty and cost before confirm, and the receipt repeats them.
- [ ] A hazard is shown as clear, hazard or not assessed - never a blank that reads as safe.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the switch-penalty preview.

## Core dependencies (out of scope)

- Ration evaluation, heat intake, water sizing, bunk assessment, feed-for-gain and mortality are engine models; the UI displays their outputs.
- Feed ingredient prices, nutrient composition and mineral toxicity limits are catalog/engine truth.
- Night herd passes and the sale gate are engine rules; the UI surfaces the results and the reasons.
- If the engine cannot produce a herd-level FCR or margin, the close-out shows an honest unavailable line instead of a UI estimate.
