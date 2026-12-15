# Irrigation pivot - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-10-irrigation-pivot.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You own a long steel pivot and one thirsty field. You read the sky and the soil, give the crop exactly the water it needs, and tuck the pipes in before the first hard freeze. It is stewardship with a stopwatch: calm, precise, a little bit heroic when the dry spell hits.

## Goals

- Make water stress legible: the player can see which field is thirsty, how thirsty, and what a pass will cost before committing.
- Make the 28-day lead a planning decision, not a surprise: order early, watch the install date, and plan the season around it.
- Make winterisation a real deadline with a visible countdown and a real, repairable consequence.
- Teach the difference between wilting point, field capacity and saturation: watering a saturated field is waste, not progress.
- Keep the economics honest: water, diesel, hours and maintenance versus yield actually recovered.
- Leave every pass, breakdown and repair traceable in the records and inbox.

## Where it appears

- **Guided Farm:** a "Water" card on the field panel when the ET deficit crosses a threshold; an **Irrigation Planner** dialog; a "Winter is coming" banner on the pivot card from 14 days before the freeze; a post-run summary card; a burst-pipe recovery card.
- **Manual:** the pivot in the machinery roster and holdings; work-order forms for `irrigate_run` and `winterise_irrigation`; rate configuration; irrigation calibration; repair, lay-up and resale forms; the field water-balance panel.
- **AI cockpit:** a pivot job view showing planned runs, the water-balance ledger, the winterisation deadline, and the model's decisions with before/after field state. A model that skips winterisation should be visibly marked as having caused the burst-pipe event.

## Core loop

1. **Notice** - the field card reads "Water deficit: 38 mm - yield risk high" and the pivot chip reads "Installed - North 40 - Ready".
2. **Choose** - open the planner, confirm the bound field, and read the recommended refill against the soil-moisture bands.
3. **Adjust** - set application rate and duration within the allowed range; the preview updates live.
4. **Confirm** - the preview shows water applied, diesel, engine hours, cost, expected stress relief, and any "near capacity" or "freeze risk" warning.
5. **See** - after the run, the moisture bar moves, the crop-stress color improves, the ledger line posts and a journal entry appears.
6. **Continue** - schedule the next check, switch to the contractor fallback if the pivot is down, or winterise when the deadline nears.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy pivot | Shop > Machinery | New only; delivery date | Cash debited once; asset enters holdings; install countdown starts |
| Track delivery | Holdings > Pivot card | - | 28-day countdown with expected install date |
| Irrigate run | Field card > Water, or plan queue | Field (locked), rate, duration, start | Work order queued or run; water, fuel, hours and cost post |
| Configure rate | Pivot detail > Settings | Application rate, field binding | Persisted setting; next preview uses it |
| Calibrate | Pivot detail > Maintenance | Calibration kind | Calibration clock resets; cost posts |
| Winterise | Pivot card > Winterise | Confirm | Lay-up fee posts; pivot marked winterised; deadline cleared |
| Repair | Pivot card > Repair | Standard / express / yard | Quote shown; downtime and parts delay; condition restored |
| Hire contractor | Field card > Water > Contractor | Acres, rate | Contractor cost; field still watered; no pivot hours |
| Sell / auction | Holdings > Pivot > Sell | Private or auction | Proceeds or receivable; NAV updates once |

- Control specificity: the planner's rate is a slider bounded by the pivot's allowed range (mm/pass, min/max/step shown) and duration a whole-hour stepper, both defaulted to the recommended refill; the bound field is a locked chip, never free-text.

## Screens and panels

- **Pivot asset page:** name, bound field, condition ring, engine hours, service due, install date, calibration status, and a large water-balance chart.
- **Irrigation planner dialog:** field chip (bound field only, with a note if the player wants a different field), soil-moisture gauge with wilting-point / field-capacity / saturation bands, ET deficit, rate slider, duration, and a live cost/benefit preview.
- **Winterisation panel:** freeze date, days remaining, checklist, lay-up cost, "Pipes at risk" state, and a single confirm button.
- **Shop compare card:** price, delivery lead, and explicit "Used: not available" / "Lease: not available" rows with a one-line reason rather than blank cells.
- **Records:** pivot log with runs, maintenance, winterisation and repair entries.
- **Empty states:** no pivot shows "Install an irrigation pivot" with the shop CTA; not yet delivered shows the delivery tracker instead of a dead action.

## Feedback and consequences

- **Before commitment:** applied millimetres, diesel litres and cost, engine hours, expected ET-deficit change, expected stress-factor change, and warnings for saturated soil, frozen conditions, or a closed irrigation window.
- **After commitment:** a journal line, the field moisture update, a crop-stress change, and an inbox entry if the pivot broke down.
- **Waste is visible:** "The root zone is already full. Most of this water will run off." with the wasted cost shown in the preview.
- **Deadline pressure:** a countdown chip turns amber at 14 days and red at 3; a missed deadline creates a burst-pipe event card with a repair quote, not a silent loss.
- **Money:** every amount is a signed ledger line; previews never show a price the ledger will not charge.
- **Deal before commitment:** the planner footer repeats applied mm, diesel, hours, round cost and cash after next to the expected stress relief, so the cost and the benefit are read together before Confirm; the winterisation panel shows the lay-up fee against the burst-pipe repair quote it avoids.
- **Receipt in the dialog:** a run ends on a summary stage - mm applied, moisture before/after, stress change, ledger line - with a "Run again" or "Check another field" action; winterisation and repair end on their own receipts with the fee or quote posted.

## Progression and unlocks

- Appears once the player owns irrigable cropland or hits the first dry-spell tutorial; the first pass is a one-slider guided task.
- Later passes unlock rate matching, calibration, the winterisation deadline, contractor fallback and repair choices.
- Knowledge cards: "When water pays", "Why saturated soil wastes diesel", "Winterising saves more than it costs".
- Complexity grows by exposing more of the same panel, not by adding new verbs.

## Failure and recovery

- **Used/lease unavailable:** the shop rows explain "Sold new and installed per field only" instead of a zero-dollar option or a raw rejection code.
- **Lead time missed:** the planner shows the install date and offers the contractor fallback with its cost.
- **Saturated field:** refused with "The root zone is already full. Wait N days." Next valid action: check another field or wait.
- **Freeze:** the run is paused or refused with a freeze warning; winterise or wait.
- **Breakdown:** an out-of-service card with readiness ETA, repair CTA and contractor fallback.
- **Missed winterisation:** burst-pipe event, repair quote, and a "next time" hint about the deadline.
- **Retry:** a rejected or cancelled run never changes field water or mints yield; retry rebinds the same field without a double charge.

## Workers and automation

- The pivot is a fixed asset, so no driver is needed for a pass; crew time appears only for service, repair and winterisation.
- A winterisation duty can be assigned in the crew panel with a due date and a completion log.
- If an irrigation controller is owned, the player sets a policy ("never irrigate above 90% field capacity", "winterise by deadline") and sees every automatic run in the log. The AI cockpit shows the policy, each automatic decision and the resulting field state.
- Automation never hides spend: automatic runs post the same preview-to-ledger trail as manual ones.

## Accessibility and comfort

- Keyboard: the field card's Water action is reachable by tab; focus lands on the rate slider; arrows adjust; Enter previews; confirm is a separate explicit button.
- Moisture bands use labels and patterns as well as color; warnings pair an icon with text.
- Reduced-motion mode stops sprinkler animation and chart tweening.
- Numbers use mm, %, hours and currency with thousands separators; deltas are always signed and explained in words.
- Gauges expose text alternatives ("42% of field capacity") for screen readers.
- Full keyboard path: the planner's rate slider takes arrows and typed entry, Tab runs field chip, gauge, rate, duration, preview, Confirm; Escape closes the planner back to the field card with focus on the Water action; the winterisation confirm is a separate explicit button, never Enter-to-submit from the checklist.
- At 360 px the planner and the water-balance chart stack into one column with no horizontal overflow; 44 px targets on the rate slider thumb and Confirm; axe clean for serious/critical violations with the planner and the burst-pipe card open; slider and stepper names include their units (mm, h).

## Player mental model and learnability

- **Prerequisites:** the student can read a field card, knows a crop can be short of water, and understands a pivot is bound to one field.
- **Likely misconception:** a wet-looking field is watered enough, or more water is always better. The soil-moisture bands separate wilting point, field capacity and saturation, and a pass on a saturated field wastes diesel.
- **First success:** water one stressed field with the one-slider guided pass and watch the moisture bar and stress color improve.
- **Teaching order:** the Water card and deficit, the planner bands, rate and duration, cost versus stress relief, winterisation, then calibration and repair.
- **Safe practice:** a rejected or cancelled run never changes field water or mints yield, and the contractor fallback waters the field without pivot hours.

## Usability risks

- **Irrigating a saturated field** - prevention: the gauge shows the saturation band and the preview names the runoff and wasted cost; recovery: "Wait N days" with another field suggested.
- **Missing the winterisation deadline** - prevention: a banner from 14 days before the freeze, amber at 14 and red at 3; recovery: the burst-pipe card carries a repair quote and a "next time" hint.
- **Assuming the pivot can water any field** - prevention: the planner shows the bound field chip only; recovery: changing the field is an explicit reinstallation flow.
- **Reading the cost preview as the final bill** - prevention: previews never show a price the ledger will not charge; recovery: every amount appears as a signed ledger line in the pivot log.
- **A missing moisture reading read as a dry field** - prevention: an unmeasured field says "moisture not measured" and the planner refuses to recommend a rate, instead of drawing the gauge at zero; recovery: check another field or wait for the next reading.
- **Losing the winterisation banner behind other alerts** - prevention: from 14 days the banner holds a fixed slot on the pivot card and the chip stays until winterised; recovery: the missed-deadline card carries the repair quote and a one-tap winterise for next season.
- **A planner dialog that traps on mobile** - prevention: Escape and a visible close both return to the field card, focus restored; recovery: cancelling never changes field water or charges diesel.

## Emotional experience and pacing

- **Before:** stewardship and mild worry as the deficit crosses the threshold.
- **During:** calm precision adjusting rate and duration against the bands.
- **After:** quiet pride as the stress color improves; honesty when the pass was mostly runoff.
- **Peak and ending:** the moisture bar moving after the run is the peak; the ledger line and journal entry are the ending. Remove the dread of a silent freeze loss.

## Juice and feedback moments

- **Run completes** (level 2): the moisture bar fills toward field capacity and the sprinkler arc sweeps once; reduced motion: bar updates without the arc; sound: water hiss, opt-in.
- **Winterisation confirmed** (level 2): the pivot folds into a stored icon and the deadline chip clears; reduced motion: instant state; sound: valve close, opt-in.
- **Saturated-soil warning** (level 1): the saturation band highlights with the wasted cost; reduced motion: same; sound: none.
- **Freeze countdown** (level 1): the chip turns amber then red as days run out; reduced motion: static text; sound: none.

## Open questions

- At what ET deficit does a pass actually pay, and is the threshold honest in the Water card?
- Do students understand field capacity without a tooltip, or does the band need a short lesson?
- Is the winterisation deadline memorable enough as a seasonal duty, or should it appear on the Today checklist every day in the last week?

## Acceptance criteria

- [ ] A student can complete the core task - water a stressed field - without reading JSON or a tool name.
- [ ] Every irreversible or expensive action (buy, winterise, repair, sell) has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected in the pivot log.
- [ ] Used and lease are shown as unavailable with a reason, not as zero-cost choices.
- [ ] A saturated field is refused in plain language with a next step.
- [ ] The winterisation deadline is visible at least 14 days ahead; missing it produces a visible repair task.
- [ ] Water applied appears in field moisture and in the ledger exactly once.
- [ ] The contractor fallback is offered when the pivot is out of service.
- [ ] A pivot on field A cannot silently water field B; changing the bound field is an explicit reinstallation flow.
- [ ] No raw tool name, JSON or field id appears in the planner; the field is a labelled chip.
- [ ] Rate and duration are bounded, unit-labelled (mm, h) and defaulted to the recommended refill.
- [ ] The deal - applied mm, diesel, hours, round cost, cash after - sits beside the expected stress relief before Confirm, with estimates labelled.
- [ ] An unmeasured moisture reading is never drawn as a dry field, and a test names that behaviour.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean with the planner and burst-pipe card open.

## Core dependencies (out of scope)

- The exact ET model, water-stress yield response, field-capacity arithmetic, burst-pipe probability, lay-up fee, diesel pricing and auction noise are engine-owned; the UX only surfaces their outcomes.
- Whether the pump consumes fuel from a buffer, and any yard-tank reserve behavior, must come from the engine; do not invent a fuel gauge the simulation cannot honor.
- If irrigation calibration or a cold-start penalty is not live in a given build, hide the control rather than showing a dead dial.
- Auction commission, transport fees and depreciation floors are engine economics; the UI displays the final numbers.
