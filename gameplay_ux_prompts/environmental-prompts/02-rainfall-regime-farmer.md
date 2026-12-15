# Rainfall-regime farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/02-rainfall-regime-farmer.md`. Focus: the Guided Farm experience of reading wet/dry spells, comparing realized rain with the seasonal anchor, and planning fieldwork inside an honest forecast.

## Player fantasy

You read the sky as a rhythm, not a dice roll. A wet spell strings three days together and you feel it, you hold the sprayer, you move the harvest window, and at season end you can say "we finished 60 mm behind the normal year" instead of "it rained sometimes". You want the weather strip to feel like a farm notebook kept by someone who knows the country: wet runs, dry runs, and a running tally against the regional normal.

## Goals

- **Read the regime:** show the current wet or dry state and how long the run has lasted, so the player plans in spells rather than single days.
- **Measure the season:** season-to-date rain against the Ames regional anchor, with the gap labelled as an estimate, never as a verdict.
- **Keep forecasts honest:** every forecast row shows uncertainty - a band when the engine publishes one, an explicit "range unavailable - treat as estimate" state when it does not - never a bare number that reads as certain.
- **Make rain change work:** wet days close fields, dry runs open windows, and the player sees the sequencing in the plan queue and on the field card.
- **Settle the season:** yield and marketing reflect the rain that actually fell, and the recap reconnects the result to the regime, not just to the forecast.
- **Teach the pattern:** the student leaves knowing that a wet spell is not the same as a wet season, and that a normal year is a distribution, not a promise.

## Where it appears

- **Guided Farm:** the Weather strip on the Crop desk with a Rain book tab - today's row, the wet/dry run chip, season-to-date rain vs anchor, and a 7-day forecast list; a Field card rain block with soil moisture and trafficability; a Rain event card when a spell turns; and the season recap's regime panel.
- **Manual:** the climate and field-status forms - today, forecast, season totals, anchor gap in millimetres - with a field picker instead of free-text ids.
- **AI cockpit:** the climate and forecast calls the model made, the regime state each returned, and any rejected call with its code and reason.

## Core loop

1. **Notice** the run chip: "Wet run, day 3" or "Dry run, day 11", plus season-to-date rain against the anchor.
2. **Choose** where to spend the dry window - plant, spray, harvest - or to wait out the wet run.
3. **Confirm** the work order with the rain outlook and the trafficability reason in view.
4. **See** the rain land or fail to land, the run length update, and the field's moisture change in the journal.
5. **Plan** the next window from the forecast list, knowing which numbers are settled and which are estimates.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the regime | Weather strip > Rain book | - | Wet/dry state, run length, season-to-date rain and anchor gap |
| Read the forecast | Weather strip | Day focus | 7-day list with per-day estimate labels and uncertainty or an unavailable state |
| Compare with normal | Rain book > Season | - | Realized rain vs Ames anchor, month by month, gap labelled estimate |
| Open a field's rain block | Field card | Field | Recent rain, soil moisture, trafficability with its reason |
| Queue fieldwork | Plan queue | Work order, field, day | Order waits for a dry, trafficable window and says what it is waiting on |
| Review the regime | Season recap | - | Wet and dry run histogram, anchor line, and the season's outcome |

- **Plan-queue controls:** field is a picker showing name and acres; the target day is a date picker bounded to the published forecast horizon and defaulted to the first dry, trafficable day; the work order is a picker, and a blocked order stays listed as "waiting on dry window - next est. day 6" instead of dropping out.

## Screens and panels

- **Rain book header:** a run chip (wet or dry), the run's day count, and three tabular figures - rain this week, season-to-date, gap to anchor - each with mm and an estimate or settled tag.
- **Spell timeline:** horizontal bars for each wet and dry run, with the current run highlighted and the longest run of the season marked; hovering a bar shows its days, total mm and the fields it closed.
- **Anchor comparison:** a month-by-month bar pair (realized vs normal) with the cumulative gap drawn as a line; the gap is labelled "estimate vs regional normal" and never claims a forecast skill.
- **Forecast list:** one row per day with an icon, a range if the engine publishes a band, an "uncertainty not published" chip if it does not, and a plain "chance of rain" text rather than a fake percentage.
- **Field rain block:** last significant rain, 7-day total, soil moisture band, and trafficability with a one-line reason ("ponded after 38 mm").
- **Empty state:** "No rain recorded yet this season. The Rain book fills as days pass." with a link to the forecast tab.

## Feedback and consequences

- **Before commitment:** the work window, the rain outlook with its uncertainty state, and the trafficability reason - all visible in the confirmation dialog.
- **After commitment:** a journal line such as "Wet run day 4: 22 mm. Spraying paused on North 40 - field not trafficable." and the plan-queue chip updating to "waiting on dry window".
- **Warnings:** a wet run extending past 5 days, a dry run past 14 days in a sensitive stage, and an anchor gap beyond one standard wet season - each worded as a watch item, not a red alarm.
- **Never hide:** that the forecast is an estimate, that the anchor is a regional normal and not this farm's history, or that a field was closed for a named reason.

- **In-dialog receipt:** queueing an order ends with the window it claimed, the rain outlook - with its uncertainty state - that justified it, and the queue chip's new waiting state, kept in the dialog until "Done" so the order's fate is visible without leaving.

## Progression and unlocks

- **New player:** the Weather strip shows today and a 3-day outlook; the Rain book opens after the first wet run, with one field and one work order.
- **Mid game:** run lengths, anchor comparison and the plan-queue dependency view unlock once the player has completed a full wet-dry cycle.
- **Later:** multi-year comparison of regimes in the recap, and a per-field rain comparison when the farm holds more than three fields.

## Failure and recovery

- "No forecast window is long enough for this pass. The next dry run is estimated at 3 days." -> the queue offers to hold the order or split it.
- "This field is ponded: 18 mm standing after the wet run." -> the card shows the drainage estimate or an honest "drainage estimate unavailable".
- "Confidence is not published for this forecast." -> the row keeps the estimate label and hides the band rather than inventing one.
- "The anchor comparison is unavailable this month." -> the panel says so and keeps the realized total visible.

## Workers and automation

- Spray and harvest orders auto-pause in a wet run; the queue chip names the run, the field and the next estimated dry day.
- The crew panel shows who is idle during the pause and offers reassignment to a dry field, never silently cancelling the order.

## Accessibility and comfort

- Keyboard path: Weather strip -> Rain book tabs -> day row -> field card -> plan queue, with focus restored on close.
- Wet and dry states use shape plus text ("W" / "D" chips), never colour alone; the anchor line is dashed as well as a different colour.
- All rain figures use mm with tabular figures; estimates carry a dotted underline and the word "est.".
- Reduced motion: the spell timeline renders statically with the current run outlined; the rain animation is optional.
- Plain 8th-grade copy: "normal" is explained as "the long-run average for this region", and "anchor" is called "regional normal" in the UI.

- At 360 px the Rain book's three header figures wrap under the run chip and the month-by-month anchor pairs stack vertically, never scrolling sideways; each tab is a 44 px target.
- Axe clean with the Rain book open; the wet/dry chip's accessible name is the visible words ("Wet run, day 3"), and the dashed anchor line is also described as the regional normal in text, not only by its dash and colour.

## Player mental model and learnability

- **Prerequisites:** the student knows rain wets soil and stops some field work, and that a forecast can be wrong.
- **Likely misconception:** that a wet week means a wet season, or that the season-to-date gap predicts the rest of the year. The Rain book places the gap beside the normal distribution and labels it an estimate to break both assumptions.
- **First success:** spotting a dry run and getting a fieldwork order done inside it before the next wet day.
- **Teaching order:** today's rain -> run chip -> forecast with uncertainty -> season-to-date vs anchor -> trafficability consequence -> recap replay.
- **Safe practice:** Practice mode; work orders paused by rain resume without penalty, and replaying a past season lets the student compare their window choices against the actual spell sequence.

## Usability risks

- **The forecast row is read as a promise** - prevention: every row carries an estimate label and either a band or an "uncertainty not published" chip; recovery: the 7-day list shows the realized outcome next to yesterday's estimate.
- **The anchor gap is read as a forecast** - prevention: the gap is titled "compared with regional normal" and drawn against the historical range; recovery: the recap explains what the gap did and did not predict.
- **A wet run is blamed for a loss it did not cause** - prevention: the journal names the field, the rain total and the blocked operation; recovery: the field history lists each event with its mm.
- **Trust risk:** a bare precipitation number implies precision the generator does not have - prevention: no point value is shown without its estimate tag, and unavailable uncertainty is stated in words.

- **A missing forecast value read as zero rain** - prevention: the row shows "uncertainty not published" and no millimetres, never a 0; recovery: tomorrow's realized outcome appears beside yesterday's estimate.
- **A blocked order silently dropped from the queue** - prevention: the order stays listed as "waiting on dry window - next est. day 6"; recovery: the queue offers hold or split instead of cancelling.

## Emotional experience and pacing

- **Before:** curiosity - the sky is doing something and the player wants to name it.
- **During:** a quiet, working rhythm while the dry window is open, tightening as the forecast shortens.
- **After:** either the satisfaction of a window well used, or the honest weight of a wet run - both attributed to named days.
- **Peak and ending:** the peak is the moment a wet run breaks and the queue resumes; the ending is the recap's anchor line. Remove the feeling of being tricked: no surprise rain without a prior estimate.

## Juice and feedback moments

- **Wet run breaks** (level 2): the run chip flips from wet to dry and the plan queue wakes with a soft pulse; reduced motion: a static chip change and a queue badge; sound: one distant drip, opt-in.
- **Anchor line updates** (level 1): the cumulative gap line steps to its new value with the number counting up; reduced motion: final number only; sound: none.
- **Season recap regime panel** (level 3): the spell histogram draws run by run, then the anchor line settles; reduced motion: the full panel appears at once; sound: a light rain bed that fades, opt-in.

## Open questions

- Is a run-length chip the clearest regime unit for students, or do they think in "days since rain"?
- How much anchor history should the Rain book show before it becomes a climatology lesson the player did not ask for?
- Should a paused work order resume automatically at the first dry day, or wait for the player to confirm?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The Rain book shows the wet/dry run, season-to-date rain and the anchor gap with an estimate label.
- [ ] Every forecast row shows uncertainty, or an explicit unavailable state when the engine publishes none.
- [ ] A wet run visibly pauses fieldwork and a dry run visibly reopens it with the reason shown.
- [ ] The recap reconciles the season's outcome against the realized rain, not only the forecast.
- [ ] When a regime, band or confidence value is not published, the UI says so instead of estimating it.

- [ ] No raw tool name, JSON or field id appears in the Rain book or plan queue; fields are listed by name.
- [ ] Every rain figure carries mm and an estimate or settled tag, and the anchor gap always says "compared with regional normal".
- [ ] A queued order shows the window it claimed and the outlook it used before Confirm, and the receipt keeps the waiting state after.
- [ ] A wet run visibly pauses an order and a dry run visibly resumes it, with the reason in the journal.
- [ ] A test names the behaviour: a forecast row without a published band shows the unavailable chip, and no row ever renders a bare number.

## Core dependencies (out of scope)

- The calibrated precipitation generator - Ames anchor, wet/dry Markov chain, Gamma rain bands and whiplash suppression - is engine authority; the UI only reads its output.
- Forecast confidence publication, a season-scale regime read, and per-day band or streak fields are engine concerns; until they exist the UI shows honest unavailable states.
- Yield and marketing settlement from realized weather remain engine authority.
