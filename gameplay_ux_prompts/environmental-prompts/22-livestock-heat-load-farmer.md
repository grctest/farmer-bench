# Livestock heat load farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/22-livestock-heat-load-farmer.md`. Focus: the Guided Farm experience of a hot stretch - reading the thermal band, protecting intake, shade and fertility, and seeing what mitigation actually saved.

## Player fantasy

It is the third hot day in a row and the herd is off its feed. You want to read the heat like a stockman: know which band today is in, see what it is costing in intake, milk and conceptions, and spend on shade and cooling where it will actually help an animal - then look back at the season and know whether the money was well spent.

## Goals

- **See heat pressure early**: today's maximum and the thermal band on the herd card, kept separate from the herd's own heat response so weather and animals are never one blurry number.
- **Protect intake**: the heat-adjusted ration is visible before feeding, and offered versus actually consumed reconciles afterwards.
- **Spend on shelter deliberately**: every shade, fan or cooling action shows its relief, cost, duration and which herd it helps before it is confirmed.
- **Defend fertility**: conception impact during a hot spell is attributed to heat and shown - or honestly marked unavailable when the engine has no number for it.
- **Prevent avoidable harm**: condition drift and heat hazards warn while a mitigation action still exists.
- **Learn from the year**: the season recap separates heat days mitigated from heat days not, with the losses beside the spend.

## Where it appears

- **Guided Farm:** the Animals desk heat card and thermal-band chip, the Weather strip, the ration panel, the shelter drawer, the breeding tab's heat note, Heat event cards in the journal, and the season recap.
- **Manual:** the herd-status, ration and shelter forms, with species and herd pickers - brief.
- **AI cockpit:** the herd view with the band and intake deltas, the calls made, and any rejected call with its reason - brief.

## Core loop

1. **Notice** the thermal-band chip on the herd card and the heat card's intake, milk and conception lines.
2. **Choose** a response: adjust the ration, deploy shade or cooling, move the herd, or hold.
3. **Confirm** the action after a preview of cost, relief and duration.
4. **See** the settled herd response the next day: intake, milk, condition and any hazard.
5. **Plan** the next hot stretch from the journal and the remaining cooling capacity.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the heat day | Herd card > Heat | - | Thermal band, today's maximum, herd intake and milk response |
| Adjust the ration | Ration panel > Heat ration | Herd, ration, amount | Heat-adjusted offer; fed versus consumed preview |
| Deploy shade | Shelter drawer > Shade | Herd, paddock, shade units | Relief, cost and duration booked as a work order |
| Run cooling | Shelter drawer > Cooling | Herd, fans, water | Relief and water cost previewed, then applied to the herd |
| Check fertility | Breeding tab > Heat note | Herd | Conception chance with the heat share attributed or marked unavailable |
| Answer a hazard | Heat card > Hazard | Herd, choice | Shed, treat, move or accept; the choice is journaled |
| Review the season | Season recap > Heat | - | Mitigated versus unmitigated heat days and their cost |

- Shelter drawer controls: the herd and paddock are preselected from the heat card and shown by name and head count, shade units and fans are bounded steppers with units, and water draw is shown as a read-only figure; a unit already assigned elsewhere is a disabled option with the other herd named.

## Screens and panels

- **Thermal-band chip:** four named bands with today's band filled, the threshold tick, and "weather only" in the label so it is never mistaken for herd status.
- **Heat card:** today's maximum in °C, intake as a percent and in kg, milk in L, and a one-line "what changed since yesterday".
- **Herd response strip:** the herd's observed condition, water use and hazard badges beside the weather band, each with its own source label.
- **Ration panel:** normal versus heat-adjusted offer, consumed quantity, and a spoilage note when feed is left.
- **Shelter drawer:** shade and cooling options as rows - relief in the unit the engine reports, cost, duration, and which herds are already assigned.
- **Breeding heat note:** conception chance with the heat penalty as a separate line; where the engine has no ambient-heat figure the row reads "Heat impact unavailable - not yet reported by the herd model."
- **Heat event card:** what the hot stretch did, what mitigation was in place, and what it saved or did not.
- **Empty state:** "No heat pressure yet. The herd card will show the first band as the season warms."

## Feedback and consequences

- **Before commitment:** the band, the expected intake and milk effect, the relief, cost and duration of each shelter action, and the water a cooling action will draw.
- **After commitment:** journal lines in plain language - the day, the band, the action, the herd and the settled change - plus the work-order status for shelter.
- **Warnings:** a band crossing, cooling capacity all assigned elsewhere, condition falling, and a heat hazard while no mitigation is left.
- **Never hide:** that relief is an engine figure and not a promise, that a heat effect is unavailable, or that a loss was heat-attributed rather than caused by feed or disease.

- **In-dialog receipt:** a shelter or ration change ends on a receipt inside the dialog - the herd, the action, the relief, the cost and the duration - with "Do another" and "Done"; the next day's settled herd response arrives as a separate, labelled update, not as part of the receipt.

## Progression and unlocks

- **New player:** the band, the heat card and shade on a single herd; the first hot day is mild and the effect is small.
- **Mid game:** heat-adjusted rations, cooling capacity and the fertility note across two herds.
- **Later:** multi-day heat waves, the hazard decisions, and the season recap comparing mitigation strategies.

## Failure and recovery

- "No shade or cooling is free: all units are with the Dairy herd." -> the drawer lists assignments and offers to reassign or wait; reassignment previews the loss to the other herd.
- "This herd is not on a heat ration yet. Set a ration first, then adjust it." -> opens the ration panel with the current offer.
- "The conception heat share is not available yet." -> the row states why and keeps the unpenalised base chance visible.
- Every refused action stays in the journal with its plain reason and the next valid step.

## Workers and automation

- Shade installation, fan servicing and extra stock-water runs are work orders with a crew, a phase and a wait-on reason; the shelter drawer shows who is free.
- A cooling action cannot silently take a worker from another herd: the conflict is shown before confirmation.
- Daily chores - feed, water, health watch - are queued work orders, and the crew panel shows what is skipped when nobody is free.

## Accessibility and comfort

- Keyboard path: herd card -> heat card -> shelter drawer -> confirm; focus returns to the band chip on close.
- Bands, hazards and costs carry an icon and text, never color alone; band names are words.
- °C, kg, L and percent with tabular figures; the estimate label sits next to every projected value.
- Reduced motion: band changes and value updates snap to the final state; the heat shimmer on the field tile is decorative and can be off.
- Plain copy: "thermal band", "intake" and "conception" get a one-line explanation on first use.

- The heat card, herd response strip and shelter drawer fit 360 px with no horizontal overflow, and each shelter row keeps 44 px targets.
- Axe serious/critical clean on the Animals desk with the shelter drawer open; the thermal-band chip's accessible name is its band word plus "weather only", and the herd response badges each carry their source in text.

## Player mental model and learnability

- **Prerequisites:** animals eat less when hot, shade and cooling help, and heat can cost milk and pregnancies.
- **Likely misconception:** that a hot day is one number and one response - students will read the band as the herd's health. The card must separate the weather band from the herd's observed response and say which is which.
- **First success:** deploying shade and watching the band chip hold one level lower the next day, with the relief value settled.
- **Teaching order:** band -> intake -> milk -> shade -> cooling -> fertility -> hazard, all by doing on a mild first heat day.
- **Safe practice:** Practice mode with a small herd, a previewed shelter cost and a cancelable action; the first heat event is small enough that a mistake is recoverable.

## Usability risks

- **The weather band is read as the herd's condition** - prevention: two labeled rows, "weather band" and "herd response", with different sources; recovery: the herd detail reconciles the two and the journal names each.
- **The heat-intake number on the card disagrees with what the herd actually ate** - prevention: one authoritative consumed figure, with any second source shown as a labeled estimate and its origin; recovery: a reconciliation row explains the difference and links to the herd record.
- **Shelter is assumed permanent** - prevention: duration and daily cost in the confirmation; recovery: the card shows the expiry day and the renew action.
- **A truncated notice hides a hazard** - prevention: always "showing 3 of 5 - open all"; recovery: the full list is one click from the card.

- **A shelter unit disabled with no visible reason** - prevention: units assigned elsewhere stay in the row with the other herd named ("with Dairy herd") and the default skips them; recovery: reassign is offered with the other herd's loss previewed.
- **A missing fertility heat share read as no impact** - prevention: "Heat impact unavailable" renders distinctly from a zero penalty; recovery: the unpenalised base chance stays visible and the herd record links.

## Emotional experience and pacing

- **Before:** alert but not alarmed - a hot week is coming and there is time.
- **During:** protective focus, weighing a cost against a visible relief.
- **After:** relief when the herd holds, and an honest weight when a loss lands despite the effort.
- **Peak and ending:** the peak is the first heat wave survived with the herd intact; the ending is the season recap that says what the mitigation bought. Remove helplessness: never show a loss without the action that could have changed it.

## Juice and feedback moments

- **Thermal band crosses** (level 1): the chip steps to the next named band with the threshold tick moving once; reduced motion: the chip changes in place; sound: none.
- **Shade or cooling lands** (level 2): the relief value settles on the shelter row and the herd tile's heat badge fades one step; reduced motion: 150 ms highlight, no motion; sound: a soft fan hum, opt-in.
- **Heat wave ends** (level 3): the recap card counts the mitigated days and the losses avoided, once; reduced motion: static recap; sound: a short warm chime, opt-in.

## Open questions

- Is a THI-style band clearer for students than a species-specific heat-load score?
- Should shelter relief be shown in degrees, in index points, or only as "one band lower"?
- How many days of heat can the forecast show before the uncertainty makes it noise rather than warning?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The herd card separates the weather thermal band from the herd's observed heat response.
- [ ] Heat-adjusted intake is visible before feeding, and offered versus consumed reconciles.
- [ ] Shade and cooling show relief, cost and duration before confirmation.
- [ ] The conception heat impact is attributed only where the engine publishes it; otherwise an unavailable state is shown.
- [ ] A heat hazard warns while at least one mitigation action is still available.
- [ ] The season recap compares mitigated and unmitigated heat days with their cost.

- [ ] A shelter or ration change ends in an in-dialog receipt with the herd, action, relief, cost and duration, and the settled herd response arrives separately labelled.
- [ ] The shelter drawer preselects the herd and paddock, uses bounded unit-labelled steppers for units and fans, and shows water draw read-only.
- [ ] A shelter unit assigned elsewhere is a disabled option naming the other herd, with reassign offering its loss preview.
- [ ] A missing fertility heat share reads "Heat impact unavailable", distinct from a zero penalty.
- [ ] The Animals desk at 360 px has no horizontal overflow, the shelter drawer is axe serious/critical clean, and the band chip is announced as its word plus "weather only".
- [ ] A test names the behaviour: the ration's offered and consumed figures reconcile on one authoritative row.

## Core dependencies (out of scope)

- Daily maximum temperature, the thermal bands, heat intake factors, shelter relief, fertility factors, condition drift and heat hazards are engine calibration; the UI displays them and never recomputes them.
- The nightly herd settlement owns the actual intake, milk, gain and conception outcomes; the UI previews and then reports.
- Weather generation decides the heat days; the UI attributes them.
- Where the engine has no published heat figure for a path, the UI shows an honest unavailable state instead of an estimate.
