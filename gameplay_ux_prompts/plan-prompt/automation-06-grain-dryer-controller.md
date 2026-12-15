# Grain dryer controller - gameplay UX prompt

> Adapted from `prompts/plan-prompt/automation-06-grain-dryer-controller.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Bring in a wet harvest and dry it overnight to a safe moisture while you sleep - a controller that saves the crop from spoilage and the player from babysitting the dryer.

## Goals

- Make moisture the number that matters: wet grain in, a 15% target out, and the cost of drying shown in fuel and delivery.
- Teach that drying is limited: a maximum bushels per call and a maximum air temperature mean you cannot dry everything at once or too hot.
- Show the danger of skipping it: wet grain held too long risks spoilage and mycotoxin.
- Keep the economics honest: use the published fuel and delivery cost figures; never invent a per-night rate or per-point fee.
- Upkeep: 8 kW, condition wear, 70,000¢ service.

## Where it appears

- **Guided Farm:** a Grain handling card, a Dryer batch planner in the action catalog, and a wet-grain alert on the storage card.
- **Manual:** operations tools for the controller plus the grain dryer and storage tools; the dryer batch tool with its schema form.
- **AI cockpit:** the model's drying decisions, the batch it planned and the resulting moisture and fuel cost.

## Core loop

1. **Notice** the wet-grain alert and the dryer card: wet bushels, moisture %, controller condition, power.
2. **Choose** - buy, bind the rule, plan a dryer batch, service, or sell.
3. **Confirm** the batch with a preview: bushels (capped), starting and target moisture, estimated fuel gallons and delivery cost.
4. **See** the result: the lot's moisture drops toward 15% and the fuel cost posts.
5. **Repeat** until the lot is safe, then store or sell it.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy grain dryer controller | Machinery > Automation | Confirm | Posts capital and cash once; needs 60+ grain acres |
| Bind `overnight_work_continuation` | Automation card > Rule | Dryer | Enables overnight drying |
| Plan dryer batch | Dryer planner | Wet lot, bushels | Dries up to the per-call cap toward 15% moisture; posts fuel and delivery cost |
| Service | Automation card | Confirm | Restores condition for the service fee |
| Sell asset | Automation card > More | Confirm | Resale to cash, removed from NAV |

- The batch planner's controls are specific: the lot is a picker carrying its moisture and bushels, bushels are a bounded slider (0 to the per-call cap, step 1, unit bu), and air temperature is a bounded number (dryer minimum to maximum, unit °C, defaulted to the safe value) - each shows its bound and unit, and the 15% target is a read-only line on the gauge, not an editable field.

## Screens and panels

- **Controller card:** condition bar with 10% marker, 8 kW chip, rule chip, last run.
- **Dryer batch planner:** a lot picker, a moisture gauge with a wet band, the 15% target line, a bushels slider capped at the per-call maximum, and a cost preview in fuel gallons and delivery cost.
- **Heat note:** the maximum drying air temperature is shown as a safety limit; exceeding it is blocked with an explanation about heat damage.
- **Wet-grain alert:** "Lot X at 22% moisture - dry it before it spoils."
- **Empty state:** "No dryer controller. Wet grain can spoil; a controller costs X¢ and needs 60+ grain acres."

## Feedback and consequences

- **Before commitment:** bushels to dry, moisture before and target after, fuel gallons, delivery cost, and the bushel cap.
- **After commitment:** the lot's new moisture, the cash line for fuel and delivery, and a journal line.
- **Warnings:** lot too wet to hold, batch over the cap, air temperature too high, no power, worn out, rule unbound.
- **No invented numbers:** the UI must only display rates that exist as published constants; otherwise it says "cost estimated from fuel price" rather than fabricating a per-point fee.
- **In-dialog receipt:** the batch ends with a receipt - bushels dried, moisture before -> after, fuel gallons and delivery cost settled, and where the lot is stored - kept on the planner until dismissed.
- **Deal visible before commitment:** the preview reads "22% -> 15% on 1,200 bu - N gal fuel + delivery X¢ - cash after Y¢", with any derived line marked "(estimate)" and the bushel cap shown beside the slider.

## Progression and unlocks

- Appears with the first wet harvest and grain storage.
- Tutorial beat: "dry your first wet lot to 15%".
- Multiple dryers and AI cockpit drying history unlock with grain volume.

## Failure and recovery

- "You need at least 60 grain acres for this controller." -> "See holdings".
- "This batch exceeds the per-call bushel limit; it will be split." -> "Review batch".
- "Drying air above 60°C risks heat damage." -> "Lower temperature".
- "No power - drying did not run." -> "Check power".
- "The controller is worn out." -> "Service".
- Rejections leave the lot unchanged.

## Workers and automation

- Crew panel shows 0.5 h/day saved and 0.25 h/day still required.
- The manual dryer batch action remains available.
- AI mode: the cockpit shows the model's batch sizing and whether it respected the moisture target and temperature limit.

## Accessibility and comfort

- Keyboard path to planner; the moisture gauge is paired with a number.
- Warnings use icon + text, not color alone.
- Bushels, %, gallons and money use tabular figures with units.
- Reduced motion disables the dryer animation.
- Escape closes the planner with a discard guard, and focus returns to the wet-grain alert or the dryer card.
- At 360 px the moisture gauge, bushels slider and cost lines stack in one column with no horizontal overflow; the slider and steppers keep 44 px targets, and axe is clean with the planner open.

## Player mental model and learnability

- **Prerequisites:** the student knows wet grain spoils, dry grain stores and drying costs fuel.
- **Likely misconception:** more heat and more bushels always dries faster and better. Both are capped - per-call bushels and maximum air temperature - and the planner must state both limits before the batch is set.
- **First success:** dry one wet lot from 22% to 15% and read the fuel and delivery cost on the journal line.
- **Teaching order:** wet-grain risk, the 15% target, the bushel cap, the temperature limit, then cost and storage.
- **Safe practice:** it appears with the first wet harvest, and the manual dryer batch action stays available beside the controller.

## Usability risks

- **Overloading a batch** - prevention: the bushels slider is capped with the limit shown; recovery: "Review batch" explains the split.
- **Drying too hot** - prevention: the heat note marks the max air temperature as a safety limit; recovery: a blocked over-limit entry explains heat damage.
- **Inventing costs** - prevention: the preview shows only published fuel and delivery figures; recovery: when no rate exists the UI says "cost estimated from fuel price" rather than a made-up fee.
- **Leaving wet grain to spoil** - prevention: the wet-grain alert names the lot and moisture; recovery: the planner opens with that lot preselected.
- **An estimated fuel cost dressed as settled** - prevention: every derived line is marked "(estimate)" until the batch settles, and the receipt replaces it with the settled figure; recovery: the journal line shows what was actually charged.
- **A batch blocked with an invisible reason** - prevention: over the cap, over the heat limit, unpowered or worn, the Review button states which and the fix; recovery: "Review batch" splits the load, or "Lower temperature" resets to the safe value.
- **A missing moisture reading read as dry** - prevention: an unpublished lot moisture says "not available" and the planner never calls it safe; recovery: the storage card keeps the wet-grain warning.

## Emotional experience and pacing

- **Before:** urgency - the harvest is wet and the clock is running.
- **During:** focused planning - bushels, moisture, cost.
- **After:** relief as the moisture gauge reaches safe storage.
- **Peak and ending:** the moisture gauge landing on 15% is the peak; the safe-storage confirmation is the ending. Remove panic - the spoilage warning should come before the loss.

## Juice and feedback moments

- **Moisture drop** (level 2): the gauge eases from the wet band to the 15% line while fuel cost posts; reduced motion: instant values; sound: low dryer hum, opt-in.
- **Batch preview** (level 1): bushels, before/after moisture and gallons appear together; reduced motion: same; sound: none.
- **Wet-grain alert** (level 1): an amber storage-card warning, not alarm red; reduced motion: same; sound: none.

## Open questions

- Do students understand moisture percentage as water content or as a quality score?
- Is the temperature limit a real player choice or just a guardrail?
- Should the dryer ever run overnight unattended, or does that remove the planning?

## Acceptance criteria

- [ ] A student can buy, bind and dry a lot without reading JSON or a tool name.
- [ ] Drying shows a preview of bushels, moisture change and cost, and requires confirmation.
- [ ] The result appears in the journal/inbox and the lot's moisture updates.
- [ ] The 15% target is visible on the gauge.
- [ ] The per-call bushel cap is enforced and explained.
- [ ] The temperature safety limit is enforced with an explanation.
- [ ] Fuel and delivery costs come from published values, never invented rates.
- [ ] Power loss and worn condition stop drying with a next action.
- [ ] Wet grain that is left undried is warned about before spoilage.
- [ ] Resale updates cash and NAV once.
- [ ] The planner's bushels field is capped at the per-call maximum and the air temperature at the dryer's limit, both unit-labelled, and the 15% target is visible on the gauge.
- [ ] The preview shows moisture before and after, bushels, fuel gallons and delivery cost, with every derived figure marked as an estimate.
- [ ] The receipt reports the settled moisture, gallons and cost, and a rejected batch leaves the lot unchanged.
- [ ] A lot with a missing moisture reading is shown as "not available", never as dry or 0%.
- [ ] At 360 px the planner does not overflow horizontally, and axe is clean with it open.

## Core dependencies (out of scope)

- Drying rates, fuel consumption, heat damage and mycotoxin risk are engine rules.
- Grain moisture, lot values and storage capacity come from the grain/storage systems.
- Fuel prices are catalog values.
- Power comes from the power system.
