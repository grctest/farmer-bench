# Summer heat-spike farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/79-summer-heat-spike-farmer.md`. Focus: the Guided Farm experience of a seeded summer heat spike that lifts daily maximum and minimum temperature and reaches crops, livestock and workers.

## Player fantasy

It is a normal July until it is not. A heat spike adds several degrees to both the high and the low, the night stops cooling, and the whole farm feels it at once - a flowering crop, a herd, and the crew. You want to see it coming as a probability, not a promise, watch it lift the temperatures, and act on three fronts before a routine hot day becomes a bad week.

## Goals

- **Read the odds:** the spike's probability and the uplift band disclosed before the hot day, as a range with an estimate label.
- **See the trigger honestly:** the seeded draw adds the published maximum and minimum uplift only on eligible summer days, and a day without the spike stays normal.
- **Feel it reach the crop:** the higher maximum changes flowering heat loss and final grade on the affected field, attributed to the day.
- **Feel it reach animals and people:** heat load on livestock and heat risk for the crew rise through the documented bands, each with an enabling mitigation.
- **Settle the difference:** the year's result versus an honest counterfactual, or an honest statement when no counterfactual seed was run.
- **Never fake precision:** the spike is a probability and a band; the forecast is a range; the loss report uses settled values.

## Where it appears

- **Guided Farm:** the Weather strip "Heat spike" chip, the three-front panel (crops, livestock, crew), the mitigation dialogs, and the season recap.
- **Manual:** the climate and field-status forms with the spike fields - brief.
- **AI cockpit:** the weather view showing the spike probability, the uplift applied and the downstream reads - brief.

## Core loop

1. **Notice** the heat spike outlook: probability, uplift band, and the days it could land.
2. **Choose** a mitigation on each front: irrigate or shade the crop, water and shade the herd, shorten crew hours.
3. **Confirm** each with cost and expected relief labeled as an estimate.
4. **See** the spike day: the temperatures lifted, the crop loss line, the herd and crew reads.
5. **Review** the week and the recap.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the outlook | Weather strip > Heat spike | - | Probability, uplift band, candidate days |
| Irrigate a field | Crop front > Irrigate | Field, water | Reduces crop heat exposure; cost shown |
| Shade or water stock | Livestock front > Cool | Herd, shelter, water | Lowers heat load; cost shown |
| Adjust crew hours | Crew front > Hours | Crew, hours | Reduces heat risk; work done falls |
| Read the loss | Spike day report | - | Crop, herd and crew lines with attribution |
| Review the season | Season recap | - | Settled result and the honest counterfactual note |

- Field, herd and crew are pickers over what the farm already knows (`Elm field · 40 ac · flowering`, `Dairy herd · 30 head`, crew by name with hours available), and the front the chip was opened from is preselected.
- Water, shade and crew hours are bounded, unit-labelled inputs - mm of irrigation against the field's water allowance, hours from 0 to the crew's day limit - defaulted to the day's need and the current limit, with the cost updating as they change.

## Screens and panels

- **Heat spike chip:** `Heat spike possible: about 1 in 4 summers, +3 to +6 °C` with a hatched band, never a single degree.
- **Three-front panel:** three cards side by side - Flowering crop (stage, heat outlook), Herd (heat load band), Crew (heat band and hours) - each with its mitigation verb.
- **Spike day report:** `Maximum 38 °C (+5), minimum 26 °C (+4)` and the resulting lines: grain-set loss on Elm field, herd intake down, one crew heat incident risk raised.
- **Mitigation dialog:** cost, expected relief as an estimate, and the residual risk.
- **Season recap:** the settled result, the spike days, and "No counterfactual seed was run" when that is true.
- **Empty state:** "No heat spike this summer so far. The outlook updates as the season is drawn."

## Feedback and consequences

- **Before commitment:** the probability and band, the mitigation cost and estimated relief, and the residual risk.
- **After commitment:** the lifted temperatures on the spike day, the attributed losses, and the journal lines per front.
- **Warnings:** spike possible, uplift at the top of the band, a flowering crop in the hot window, herd water low, crew hours over the heat limit.
- **Never hide:** that the spike may not happen, that the uplift is a band, that mitigations reduce but do not remove the loss, and whether a counterfactual was actually run.
- **Receipt:** each mitigation ends on an in-dialog receipt - the cost posted, the band or exposure after, and the residual risk that remains - with "Do another" keeping the same front selected.
- **The deal before commitment:** the mitigation dialog shows the cost, the estimated relief and the residual risk together against the current probability band before the buy is enabled; a mitigation bought on a spike that does not fire says so on the receipt.

## Progression and unlocks

- **New player:** the outlook and one front (the crop).
- **Early:** the crew front with hours.
- **Mid game:** the herd front and multi-front mitigation budgeting.
- **Later:** comparing spike and non-spike seasons in the recap.
- **Deliberately withheld:** the exact uplift until the first spike day, then always shown with the band.

## Failure and recovery

- "No spike this summer: the draw did not fire. Mitigations were not wasted - shade stays ready." -> the honest outcome.
- "Water for the herd is low during the spike." -> the water action, with the stock-water link.
- "Crew hours exceed the heat limit: a break is required." -> the adjusted schedule.
- "Counterfactual unavailable: no comparison seed was run." -> an honest statement, not an invented difference.
- Every refusal stays in the journal with the reason and the enabling action.

## Workers and automation

- Crew heat duties appear on the day plan: shade breaks, water stops, shortened hours, and who covers what.
- Automation may cool the herd by rule, but posts a receipt and can be disabled.
- If no crew can cover the herd water during the spike, the card says so and names the blocker.

## Accessibility and comfort

- Keyboard path: Weather strip -> heat chip -> front panel -> mitigation dialog -> confirm -> spike day report.
- Temperatures in °C with tabular figures; bands written as text ranges; severity icon + word.
- The three-front panel has a linear list view for screen readers, front by front.
- Reduced motion: the uplift chip appears statically; loss numbers snap.
- Plain copy for "uplift", "heat load" and "counterfactual", each explained on first use.
- The three-front panel and each mitigation dialog reflow to one column at 360 px with no horizontal scroll, and the mitigation verbs and stepper buttons keep 44 px touch targets.
- Axe serious/critical clean on the Weather strip with the mitigation dialog open; the visible label is the accessible name ("Shade and water the herd"), and the probability is written in words ("about 1 in 4 summers") with the band as text, not only a hatch pattern.

## Player mental model and learnability

- **Prerequisites:** the student knows hot weather can hurt plants, animals and people.
- **Likely misconception:** that a spike is a certain extra temperature on every day, or that the animals and crew are unaffected if the crop looks fine. The hatched band corrects the first; the three-front panel corrects the second.
- **First success:** seeing the same spike day hit all three fronts and choosing one mitigation that visibly helps.
- **Teaching order:** probability -> uplift band -> crop -> crew -> herd -> mitigation -> settlement.
- **Safe practice:** practice mode with a guaranteed spike and free mitigations.

## Usability risks

- **The spike is treated as certain once the season is hot** - prevention: a probability chip with "about 1 in N", not a countdown; recovery: the season's draw result.
- **The uplift is read as exact** - prevention: a band on the chip and the report, with the settled value only after the day; recovery: the day report.
- **One front is managed and the others forgotten** - prevention: the three-front panel shows every front together, with unmanaged fronts flagged; recovery: the spike day report names each.
- **The recap overclaims a loss difference** - prevention: "no counterfactual was run" when true; recovery: only settled numbers shown.
- **A mitigation disabled with no visible reason** - prevention: when cash or stock water is short the verb stays visible with the gap on its face ("costs $220, cash is $140") and the default skips it; recovery: the receipt and the recap list what was not bought.
- **A missing counterfactual read as a zero difference** - prevention: the recap prints "No counterfactual seed was run - no difference is claimed" in the same slot a difference would occupy; recovery: only settled season lines are shown beside it.

## Emotional experience and pacing

- **Before:** a summery calm with a glance at the odds.
- **During:** an onset of urgency as the temperatures lift and three fronts light up at once - busy, not chaotic.
- **After:** a tired, informed read of what it cost and what the mitigations bought.
- **Peak and ending:** the peak is the spike day landing; the ending is the recap. Remove spectacle: a probabilistic event does not get screen shake.

## Juice and feedback moments

- **Spike day lands** (level 2): the temperature chips step up once and the three front cards glow in turn; reduced motion: final values only; sound: one dry heat shimmer, opt-in.
- **Mitigation pays off** (level 2): the affected front's band steps down and the receipt shows the relief; reduced motion: final band; sound: none.
- **Herd cooled** (level 2): the herd card settles from high to moderate; reduced motion: static; sound: none.
- **Season recap** (level 1): the settled lines appear quietly, with the counterfactual note if any.

## Open questions

- Is a probability of a spike more teachable than a range of expected extra degrees?
- Should the three fronts be shown together or one at a time for a new player?
- How do we make an animal heat-load band feel concrete without a health screen?
- Is a counterfactual seed comparison something a student should ever be shown, or is it a benchmark-only idea?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The heat spike outlook shows a probability and an uplift band labeled as an estimate.
- [ ] The spike day report shows the realized maximum and minimum and the losses attributed on each front.
- [ ] Crop, livestock and crew each have a visible mitigation with cost and estimated relief.
- [ ] The recap never claims a spike-versus-no-spike difference the engine did not run.
- [ ] Each mitigation ends in a receipt with the cost posted, the band after and the residual risk; "Do another" keeps the same front selected.
- [ ] The mitigation dialog shows cost, estimated relief and residual risk against the current probability band before the action can be confirmed.
- [ ] Field, herd and crew are pickers with readable labels; water and hours are bounded, unit-labelled and defaulted, and no raw id is typed.
- [ ] A mitigation the farm cannot afford stays visible with its reason on the face, never a silently disabled button.
- [ ] The three-front panel at 360 px has no horizontal overflow, the mitigation dialog is axe serious/critical clean, and Escape closes it with focus returned to the front card.

## Core dependencies (out of scope)

- The spike probability, uplift and eligible days are engine weather decisions; the UI displays them and never recomputes them.
- Whether the spike reaches temperature, yield, livestock health and worker safety is engine behavior; the UI reports the settled effects.
- Counterfactual comparison runs are engine or benchmark tooling; the UI can only report one that was actually run.
- Forecast temperatures come from the weather engine; the UI always shows a band, never a false precise number.
