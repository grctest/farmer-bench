# Sunlight-day-length farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/10-sunlight-day-length-farmer.md`. Focus: the Guided Farm experience of day length, solar radiation, GDD, photoperiod and vernalization as the pacemakers of crop development.

## Player fantasy

You are the grower who reads the light calendar. Latitude and date set the day length, the sun sets how much energy the canopy receives, and warmth accumulates into heat units. You want to feel the year tilt - the long push of June, the stall of December - and to plant so that a sensitive stage lands in the light and thermal window it needs, not by luck but by reading the numbers.

## Goals

- **See the pacemakers together:** day length in hours, daily solar radiation, accumulated GDD against the stage threshold, and each crop's base temperature and upper cutoff on one field card.
- **Plant with the calendar in view:** a planting date previews projected stage dates from thermal time, so the player chooses a sowing date instead of discovering one.
- **Respect the gates:** photoperiod and vernalization appear as reasons a stage is waiting, never as silent stalls.
- **Follow development to consequences:** stage transitions change harvest timing, quality and pest exposure, and the player sees the effect, not just the label.
- **Learn the difference between light and warmth:** day length is astronomical and exact; solar radiation is a forecast with a band; GDD is an accumulation from measured temperature.
- **Earn from timing:** a season recap pairs each planting window with its settled outcome and never invents a counterfactual the engine did not run.

## Where it appears

- **Guided Farm:** the Crop desk "Light & thermal time" card, the day-length ribbon in the Weather strip, the stage ladder on field detail, the planting dialog's projected stage dates, and journal posts for stage transitions and gate waits.
- **Manual:** the field-status and climate forms (`get_field_status`, `get_climate`) with field and crop pickers - brief.
- **AI cockpit:** the field view showing the reads the agent made (day length, GDD, vernalization, photoperiod) and the stage deltas they produced - brief.

## Core loop

1. **Notice** the light card: today's day length, solar radiation with its forecast band, GDD against the next stage, and any gate badge.
2. **Compare** crops or varieties by base temperature, photoperiod type and chilling requirement before choosing what to plant.
3. **Preview** a planting date and watch the projected stage dates shift; confirm only when the sensitive stage lands where you want it.
4. **Follow** the stage ladder as GDD accrues, and read why a stage waits when it stalls.
5. **Review** the season recap and carry the lesson into the next planting window.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the light card | Crop desk > field | Field | Day length, solar radiation band, GDD, base temperature, gate badges |
| Compare crops | Crop desk > Compare | Two crops or varieties | Base temperature, upper cutoff, photoperiod type, chilling requirement side by side |
| Preview a planting date | Plant dialog | Crop, field, date | Projected stage dates and gate status, labeled as an estimate |
| Commit planting | Plant dialog > Confirm | Crop, field, seed rate, date | A stand whose GDD starts from the sowing date |
| Open a gate reason | Stage ladder > locked stage | - | The photoperiod or vernalization reason with hours accrued and requirement |
| Review the season | Season recap | - | Settled outcomes and the planting windows that produced them |

- **Seed-rate control:** the plant dialog's seed rate is a bounded number (seeds/ac, min-max-step, unit chip) defaulted to the crop's recommended rate, and the projected stand and its effect on GDD accrual are shown before Confirm.

## Screens and panels

- **Light & thermal time card:** day length as `14 h 32 min`, solar radiation today as `18.4 MJ/m²` with a 7-day band, and a GDD thermometer showing accumulated degree-days against the next stage threshold, with base temperature and upper cutoff printed on the scale.
- **Gate badges:** a locked stage shows one of two chips - "Needs long days (14 h +)" or "Needs chilling (640 / 900 h)" - never a bare grey lock.
- **Vernalization bank:** a fill meter of hours accrued, the crop requirement, days counted, and days skipped because they were outside the cold band, with a one-line explainer.
- **Day-length ribbon:** a year strip of sunrise-to-sunset length by month with a marker for today; labeled exact, in contrast with the radiation band.
- **Stage ladder:** each stage with its name, status (reached, current, projected, locked) and a bracketed projected date when it is an estimate.
- **Planting preview:** projected dates for every stage under the chosen date, plus the gates that will apply at flowering.
- **Empty state:** "No stand yet. Plant a crop to start the thermal clock." with the planting verb.

## Feedback and consequences

- **Before commitment:** the planting preview shows projected stage dates as estimates, the photoperiod type at flowering, the chilling requirement, and a plain warning when the chosen date cannot finish in the season.
- **After commitment:** the stand appears with the sowing date as the GDD origin, and the stage ladder begins.
- **Stage transitions:** a journal line names the stage, the GDD that triggered it, and any gate satisfied that day.
- **Gate waits:** when a stage stalls, the card names the gate, the accrued amount and the requirement - and says that a warm week may add nothing to chilling.
- **Never hide:** that projected dates are estimates, that solar radiation is a forecast with a band, that day length is exact, and that a chilling shortfall is not fixed by more heat.

- **In-dialog receipt:** planting ends with a receipt that repeats the sowing date as the GDD origin, the projected stage dates with their estimate marks, and the gates expected at flowering - so the estimate the player accepted is the one they can revisit.

## Progression and unlocks

- **New player:** one spring field and one crop; the light card shows day length, solar radiation and GDD only.
- **Early:** the planting preview and the stage ladder; the first gate explanation appears when a crop waits on photoperiod.
- **Mid game:** winter crops bring the vernalization bank and the warm-winter warning; the compare view opens.
- **Later:** multi-field and multi-variety planning, and a recap that pairs each planting window with its settled outcome.
- **Deliberately withheld:** upper-cutoff detail until a crop first loses hours to it, then revealed with a one-line explanation.

## Failure and recovery

- "Jointing is waiting on chilling: 640 of 900 hours. This warm stretch adds no chilling." -> the meter is shown, with the next cold nights in the forecast band.
- "This crop cannot reach maturity before the season ends at this planting date." -> the date picker opens with the latest viable date highlighted as an estimate.
- "Solar radiation forecast is unavailable for these days." -> an honest unavailable state, not a zero and not a guess.
- "This variety needs short days to flower, and the projected flowering date is in long days." -> the compare view opens with a short-day alternative.
- Every refusal stays in the journal with the plain-language reason and the enabling action.

## Workers and automation

- Planting work orders carry the projected stage dates, so the crew plan and the light plan are the same plan.
- The automation panel may suggest a planting window, but it shows the estimate and the gates and never commits silently.
- If the engine does not publish a stage projection for a field, the work order shows "projection unavailable" rather than a made-up date.

## Accessibility and comfort

- Keyboard path: Weather strip ribbon -> Crop desk card -> stage ladder -> gate detail -> planting dialog -> confirm.
- Day length is shown as hours and minutes and also as a phrase ("long day"), never as a dial only.
- Solar radiation and GDD carry units (`MJ/m²`, degree-days) and tabular figures; estimates use a distinct style from settled values.
- Gate states use icon + text, not color alone; a locked stage is announced as "locked, needs chilling" to screen readers.
- Reduced motion: the ribbon sweep and the GDD count-up snap to their final values.
- Plain 8th-grade copy; "photoperiod" is explained on first use as "day length decides whether some crops flower".

- At 360 px the day-length ribbon becomes a labelled month list and the stage ladder scrolls vertically with 44 px stage rows; no horizontal overflow.
- Axe clean with the plant dialog open; the gate badge's accessible name is the full sentence ("locked, needs 640 of 900 chilling hours"), and the radiation band is named as an estimate.

## Player mental model and learnability

- **Prerequisites:** the student knows plants need warmth and light, that seasons change, and that different crops grow at different speeds.
- **Likely misconception:** that calendar days are development - a March-planted and an April-planted crop are not one stage apart, and the preview exists to show the gap. A second misconception is that warmer is always faster; the upper cutoff is revealed when it first bites.
- **First success:** changing a planting date in the preview and watching the projected flowering date move off a too-short day.
- **Teaching order:** day length (exact) -> solar radiation (band) -> GDD -> base temperature -> photoperiod gate -> vernalization gate, each taught on the crop the player already has and then reused.
- **Safe practice:** practice mode where the preview is free to change; planting is the only commitment, and the preview never mutates state.

## Usability risks

- **GDD is read as a countdown to harvest** - prevention: the stage ladder shows each stage threshold, not one total; recovery: opening a stage shows what it waits on.
- **The radiation forecast is read as exact** - prevention: every radiation number in the planning view carries a band and an "estimate" label; recovery: the 7-day table.
- **A stalled stage is blamed on bugs or bad seed** - prevention: the gate badge names the reason and the requirement; recovery: the gate detail links the crop requirement and the accrued hours.
- **A chilling shortfall is treated as a heat problem** - prevention: the vernalization bank counts only days in the cold band and says so; recovery: the warm-winter warning offers the replant or switch decision.

- **A missing radiation day read as zero energy** - prevention: "radiation not recorded for this day" in the row; recovery: the 7-day band shows the neighbouring days.
- **A disabled Confirm with no reason** - prevention: when the date cannot mature, Confirm stays visible with "cannot reach maturity by season end - latest viable date June 3"; recovery: the date picker opens with that date highlighted.

## Emotional experience and pacing

- **Before:** quiet curiosity - the year is a clock and the player is learning to read it.
- **During:** absorbed planning as dates move in the preview and gates light up, with small setbacks when a warm week stalls the chill bank.
- **After:** the satisfaction of a stage landing near its projected date, or the fair disappointment of a late planting.
- **Peak and ending:** the peak is the first gate unlocking on the day the player planned for; the ending is the season recap pairing a planting window with its outcome. Remove the feeling of a spreadsheet: no more than four numbers on the card at once.

## Juice and feedback moments

- **Day-length ribbon sweeps to today** (level 1): the marker eases along the year strip and the hours text ticks; reduced motion: marker jumps to today with final text; sound: none.
- **Stage transition** (level 2): the stage chip flips from projected to reached, the GDD thermometer settles, and one journal line slides in; reduced motion: chip and number swap with a 150 ms highlight; sound: one soft chime, opt-in.
- **Gate unlocks** (level 2): the locked chip breaks into the reached chip and the reason line becomes "chilling satisfied"; reduced motion: static swap; sound: none.
- **GDD count-up** (level 2): the day's degree-days add to the total; skippable by input, always ending on the settled value.

## Open questions

- Is day length better as a ribbon across the year or a clock per day, for a student who has never thought about latitude?
- Should base temperature and upper cutoff sit on the main card or one layer down, given four numbers is already a lot?
- How do we warn that a winter crop may never joint without making a new player feel punished for choosing one?
- Does the season recap have enough settled data to be teachable when no light-driven counterfactual exists?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field card shows day length, solar radiation with an estimate label and band, accumulated GDD against the next stage, and the crop's base temperature.
- [ ] A locked stage names its gate (photoperiod or vernalization) with hours accrued and the requirement.
- [ ] Changing the planting date updates the projected stage dates before the player confirms.
- [ ] An unavailable radiation forecast or stage projection shows an honest unavailable state, never a zero or a guess.
- [ ] The season recap reports settled outcomes and does not claim a counterfactual the engine did not run.

- [ ] No raw tool name, JSON or field id appears on the light card or plant dialog; fields and crops are named.
- [ ] Day length is hours and minutes, radiation MJ/m² with a band, GDD degree-days - each unit-labelled, estimates distinct from settled.
- [ ] The planting preview updates before Confirm and the receipt keeps the accepted estimates and gate expectations.
- [ ] A locked stage states its gate and requirement in text, and an unavailable projection says so rather than showing a date.
- [ ] A test names the behaviour: moving the planting date moves the projected anthesis off a short-day window and the gate badge updates.

## Core dependencies (out of scope)

- Day length, quarterly GDD, base temperature, upper cutoff, photoperiod and vernalization are computed by the agronomy and phenology engine; the UI displays them and never recomputes them.
- Day length and solar radiation are anchored to the calibrated weather location; the UI may show the latitude as provenance but does not derive its own solar model.
- Daily solar radiation and temperature come from the weather engine; the UI cannot manufacture a radiation value when the record lacks one.
- Whether a light-sensitive crop can mature in-year, and whether a light-driven counterfactual exists, are engine and calibration questions; the UI reports what happened, not what might have.
