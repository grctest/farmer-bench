# Heat-dome-extreme farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/13-heat-dome-extreme-farmer.md`. Focus: the Guided Farm experience of a catalogued multi-day heat dome - trigger bands, return intervals and impact bands reshaping a season.

## Player fantasy

You are bracing for the big one. Not a hot afternoon but a dome: five or more days of punishing heat that parks over the region and rewrites the month. You want to know its odds before it comes, watch it arm day by day, see exactly which crops and animals it hurt and by how much, and come out the other side having planned rather than merely survived.

## Goals

- **Know the odds:** the dome's trigger band, its return interval ("a season like this about once in 7 years") and its magnitude band, presented as probability ranges rather than a countdown.
- **Stage around it:** planting and work windows planned against the dome outlook when the regime allows, with the uncertainty explicit.
- **Watch it arm:** consecutive hot days accumulate toward the trigger, visible each day, so the event is never a surprise when it fires.
- **Feel the impact honestly:** magnitude bands map to named effects on development, flowering and yield, with each affected entity listed and its loss attributed.
- **Compound fairly:** when another hazard overlaps, the card shows both and the combined effect without pretending to be a precise multiplier.
- **Settle and learn:** the season recap shows what the dome cost and whether planning around it paid.

## Where it appears

- **Guided Farm:** the Weather strip "Extreme heat" card with the dome outlook, the arming tracker during a hot streak, the impact report after the event, and the planting preview's heat shading.
- **Manual:** the climate and field-status forms with the event status - brief.
- **AI cockpit:** the event view showing the trigger state, magnitude band, return interval and the calls that acted on it - brief.

## Core loop

1. **Notice** the extreme-heat card: regime, trigger band, return interval, magnitude band with its probability range.
2. **Choose** whether to shift planting, advance harvest, prioritize water, or prepare shade and stock water.
3. **Confirm** the preparation with costs and expected benefit labeled as estimates.
4. **Watch** the arming tracker count consecutive hot days and fire at the threshold.
5. **Read** the impact report and the season recap, then adjust next year's plan.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the dome outlook | Weather strip > Extreme heat | - | Trigger band, return interval, magnitude band with probability range |
| Preview planting shift | Plant dialog | Crop, field, date | Stage dates against the dome shading, as an estimate |
| Prepare shade or water | Heat card > Prepare | Stock, shelter, water source | Readiness state and cost previewed |
| Advance harvest | Harvest card | Field, machine | Brings harvest before the dome; trade-off shown |
| Watch the arming | Heat card > Arming | - | Consecutive hot days toward the trigger and the days remaining |
| Read the impact | Impact report | - | Affected entities, band, and attributed losses |
| Review the season | Season recap | - | Dome cost and planning outcome |

- Preparation dialog controls: the field is preselected from the heat card and shown by name and acres, shade stock and water source are pickers listing what the farm already has (`Shade cloth · 2 rolls · covers 3 ac`, `South creek tank · connected`), and every quantity is a bounded stepper with its unit ("Water per day · 200-2,000 gal", whole numbers only) defaulted to the herd's current need.

## Screens and panels

- **Dome outlook card:** a calm amber card - "Extreme heat possible this season: about a 1-in-7 chance at this severity" - with the trigger band ("5+ days above the heat threshold"), the magnitude band as a range, and a plain note that the band is an estimate from the climate regime.
- **Arming tracker:** a row of day chips, each hot day filled, with "3 of 5 hot days - if the next 2 are hot, the dome arms" and the forecast band beside it.
- **Impact report:** each affected field, herd or crew with the band applied, the loss as a number, and a compound note when another hazard overlapped.
- **Planting preview shading:** the dome window shaded on the timeline with a "possible" hatch, never a solid block.
- **Return-interval explainer:** one line - "Return interval means how often a season this hot is expected, not how long until the next one."
- **Empty state:** "No extreme heat this season so far. The outlook updates as the regime is drawn."

## Feedback and consequences

- **Before commitment:** preparation costs, the expected benefit labeled as an estimate, and the honest chance that the dome may not fire at all.
- **After commitment:** the arming tracker updates daily; when the dome fires, the impact report lists each affected entity and the journal records the event.
- **Warnings:** the dome is possible this season, the arming threshold is near, the magnitude band is at its upper end.
- **Never hide:** that the magnitude is a band, that the return interval is an expectation not a schedule, that a prepared season with no dome still costs the preparation, and that compound effects may be less than the sum of the parts.

- **In-dialog receipt:** the preparation dialog ends on a receipt inside itself - the fields prepared, the shade and water booked, the cost posted and readiness before -> after - with "Do another" and "Done"; it does not close into a toast, and a season with no dome still shows what the readiness is worth.

## Progression and unlocks

- **New player:** the dome outlook as a plain sentence and a single impact line after the first event.
- **Early:** the arming tracker; preparation verbs for shade and water.
- **Mid game:** the planting preview shading and harvest advance.
- **Later:** the compound note and the recap comparison across seasons.
- **Deliberately withheld:** the exact trigger threshold is shown as a band at first, then as a number once the player has seen one arming cycle.

## Failure and recovery

- "The dome did not fire this season: the hot streak ended at 3 days. Preparation was not wasted - shade stays ready for the next one." -> the honest outcome with the preparation's residual value.
- "No water source is connected to this shelter." -> the water card opens with the connection verb.
- "The impact band is unavailable for this herd: the engine did not publish a heat-load value." -> an honest unavailable state with the next enabling tool.
- "Harvest cannot be advanced: the crop is not yet at harvestable moisture. The dome may arrive first." -> the trade-off is stated, and the shatter or heat risk is named.
- Every refusal stays in the journal with the reason and the enabling action.

## Workers and automation

- Crew heat-safety duties appear during the dome: shaded breaks, water stops and a reduced outdoor schedule, shown on the day plan.
- Automatic preparations (shade deployment, stock water) show their state and cost and can be reversed.
- If the automation cannot act - no crew, no water - the card says so and names the blocker.

## Accessibility and comfort

- Keyboard path: Weather strip -> extreme heat card -> arming tracker -> preparation dialog -> impact report.
- All bands carry a text range and a severity word; no color-only heat map.
- Temperatures use °C with tabular figures; probabilities are written as "about 1 in 7" alongside any percent.
- Reduced motion: the arming chips fill without pulse; the impact numbers snap to their values.
- Plain 8th-grade copy; "return interval" and "magnitude band" each have a one-line tooltip.

- The heat card, arming tracker and preparation dialog fit 360 px in one column with no horizontal overflow, and every chip and stepper is at least 44 px tall.
- Axe reports no serious or critical violations with the preparation dialog open; its accessible name matches the visible title ("Prepare for extreme heat"), and the capacity and cost changes are announced in words, not only as a bar.

## Player mental model and learnability

- **Prerequisites:** the student knows heat hurts crops, animals and people, and that some seasons are hotter than others.
- **Likely misconception:** that a 1-in-7-year event is due this year, or that the dome is certain once it is hot. The return-interval explainer and the arming tracker correct both: odds are not a schedule and heat is not yet a dome.
- **First success:** watching the arming chips fill and understanding exactly why the dome did or did not fire.
- **Teaching order:** outlook -> arming -> impact on one entity -> preparation -> compound note -> recap.
- **Safe practice:** practice mode with a guaranteed dome, so the player can see the whole arc once without risking the real season.

## Usability risks

- **The return interval is read as a countdown** - prevention: the explainer sits beside the number and the wording is "about 1 in 7 seasons"; recovery: the recap shows the seasons drawn so far.
- **Preparation is skipped because the dome "probably won't happen"** - prevention: the card shows the cost of the impact band beside the cost of preparation; recovery: the residual readiness value after a no-fire season.
- **The magnitude band is read as a precise forecast** - prevention: show a range, label it an estimate, and never show a single peak temperature as certain; recovery: the impact report uses settled values.
- **Compound loss is misattributed to the dome** - prevention: the impact report names every contributing hazard; recovery: the journal entry keeps each event separate.

- **A preparation option disabled with no visible reason** - prevention: a field already shaded or a shelter with no water connection stays listed with the reason written out ("shade already deployed here", "no water source connected") and the default skips it; recovery: the card links straight to the missing step.
- **The probability shown as a single settled number** - prevention: always a range with "about 1 in 7" beside any percent and an estimate tag; recovery: the impact report and the recap use settled values.

## Emotional experience and pacing

- **Before:** a low rumble of anticipation - something big might be coming, and there is time.
- **During:** rising attention as the chips fill, then a sharp, fair hit when the impact lands.
- **After:** exhausted but informed - the report is readable and the loss is explained.
- **Peak and ending:** the peak is the day the dome arms; the ending is the impact report. Remove spectacle: no screen shake, no alarm klaxons, no fake drama for a probabilistic event.

## Juice and feedback moments

- **Arming chip fills** (level 2): one day chip settles with a small warm glow and the "days remaining" text ticks down; reduced motion: chip and text swap; sound: none.
- **Dome arms** (level 3): a single wide amber wave crosses the weather strip and the event badge appears, once; reduced motion: badge appears with a 200 ms highlight; sound: one low sustained note, opt-in.
- **Impact report settles** (level 2): each affected entity's loss line appears in order; reduced motion: all lines at once; sound: none.
- **Season recap** (level 1): the dome cost line and the planning verdict appear quietly.

## Open questions

- Does a rare event teach better through a guaranteed practice dome or through waiting for a real one?
- Should the arming tracker be visible all summer or only once the outlook says the dome is possible?
- How does a player judge whether preparation was worth it when the dome never fires?
- Is the return-interval concept worth teaching at all in the first year?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The dome outlook shows the trigger band, the return interval and the magnitude band as a probability range labeled as an estimate.
- [ ] The arming tracker shows consecutive hot days toward the trigger every day of a hot streak.
- [ ] The impact report names each affected entity and attributes its loss to the settled band.
- [ ] A season without a dome is reported honestly, with the preparation's residual value.
- [ ] Compound events name every contributing hazard rather than crediting the dome alone.

- [ ] Preparing for the dome ends in an in-dialog receipt with the fields prepared, the cost posted and readiness before -> after, and "Do another".
- [ ] The preparation dialog uses field and stock pickers with readable labels, no raw id typed, and bounded unit-labelled steppers defaulted to current need.
- [ ] A preparation option that cannot be used is disabled with its reason written out, never silently missing.
- [ ] The outlook's probability is a range labelled an estimate everywhere it appears, and missing values read "not published", not zero.
- [ ] The heat card at 360 px has no horizontal overflow, the dialog is axe serious/critical clean, and Escape returns focus to the card.
- [ ] A test names the behaviour: no dome this season still shows the preparation's residual readiness on the receipt.

## Core dependencies (out of scope)

- Whether the dome arms, its magnitude band and its annual probability are engine and calibration decisions; the UI displays them and never recomputes them.
- Compounding with overlapping events is engine behavior; the UI may show the components but not invent a multiplier.
- Whether the regime actually injects the dome's multi-day temperatures into daily weather is engine behavior; the UI must not draw a dome the weather did not produce.
- Disaster assistance and settlement are engine authority; the UI reports what settled.
