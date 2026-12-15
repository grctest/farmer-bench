# Soil-lab-latency farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/information/15-soil-lab-latency-farmer.md`. Focus: the Guided Farm experience of waiting for a soil test, understanding why the reading is noisy, and only getting the nitrate credit when the lab result actually arrives.

## Player fantasy

You are the farmer with a paper bag of soil on the truck seat. You know the lab takes days, that where you sampled matters, and that the nitrate number is worth money at fertiliser time - but only when it is real. You want a clear "in the lab" state, a report you can read when it lands, and no magic credit appearing before the envelope does.

## Goals

- **Sample deliberately:** the sampling action shows its composite cost and records where and how the sample was taken.
- **Wait honestly:** a pending card shows the expected business days and the day the result becomes available.
- **Read a noisy value:** the report shows the reading with its sampling conditions, confidence band and age.
- **Apply the credit late, never early:** the nitrate credit appears in the fertilise dialog only after the report is available.
- **Change a decision:** the credit can adjust a real nitrogen rate.
- **Stay honest:** if the lab has no turnaround or no credit published, the card says so.

## Where it appears

- **Guided Farm:** the Soil lab card in More Tools, the pending-result inbox card, the soil report drawer and the nitrate credit line in the fertilise dialog.
- **Manual:** the `soil_test`, `get_soil_report` and `get_soil_status` forms with a field picker - brief.
- **AI cockpit:** the sample call, the business-day wait and the report delivery with its nitrate credit - brief.

## Core loop

1. **Notice** the Soil lab card: fields without a recent test, and the composite cost.
2. **Sample** a field, choosing where to take the sample.
3. **Track** the pending card: "in the lab, available day 14".
4. **Poll** the report drawer across business days.
5. **Read** the report when it lands: value, conditions, confidence, age.
6. **Fertilise** and see the nitrate credit applied - only now - to the nitrogen rate.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Order a soil test | Soil lab card | Field, sampling plan | Charges the composite cost and records conditions |
| Track a sample | Pending card | Sample | Shows days elapsed and the available day |
| Read the report | Inbox | Sample | Opens the value, conditions, confidence and age |
| Check availability | Report drawer | Sample | Shows pending or available, never a partial value |
| Apply nitrate credit | Fertilise dialog | Field | Adjusts the nitrogen rate with the credit cited |
| Compare with a scout | Report drawer | Field | Shows the scout reading beside the lab reading |
| Choose a field to sample | Soil lab card | Field | Picker of fields without a recent test, each with its last test date and acres - never free-text field id |
| Set the sampling plan | Sample dialog | Depth, points | Bounded whole-number probes with a unit and a default; the composite cost updates live |

## Screens and panels

- **Soil lab card:** fields with their last test date, an "order" button with its price and a note on what sampling conditions change.
- **Pending card:** a sample id, the day taken, the expected business-day count and a progress line; no value is shown early.
- **Soil report drawer:** the reading with units, the sampling conditions, the confidence band, the age and a plain "this is an estimate from a sample, not the whole field".
- **Nitrate credit line:** in the fertilise dialog, "Nitrate credit from the day-14 report: -18 kg N/ha", with a link to the report.
- **Empty state:** "No soil samples yet. Order one from the lab card to start a report."
- **Unavailable state:** "This lab does not publish a turnaround. The pending card shows 'day unknown'."

## Feedback and consequences

- **Before commitment:** the sample dialog shows the composite cost, the field and what conditions will be recorded.
- **After commitment:** a journal line "Sent a soil sample from field 3 on day 10; report expected day 14".
- **At availability:** the inbox card flips to "ready" and the fertilise dialog gains the credit line.
- **Warnings:** "This report is old for the crop stage you are fertilising" and "The sample conditions are poor - the reading may be noisy".
- **Never hide:** the cost, the expected day, the sampling conditions, the confidence or the age.
- **Deal visible before commitment:** the sample dialog shows the composite cost, the field and the exact conditions that will be recorded before the order is sent; nothing is charged until the player confirms.
- **In-dialog receipt:** after ordering, the dialog keeps a receipt with the sample in words, the cash line, the day taken, the expected business-day count and the available day; it stays until dismissed and links the pending card.

## Progression and unlocks

- **New player:** the lab opens with one field and a short turnaround, so the wait fits one session.
- **Early:** sampling conditions appear and the first nitrate credit changes a rate.
- **Mid:** multiple pending samples and the scout comparison.
- **Later:** the report history shows how old readings age and when to resample.

## Failure and recovery

- "The lab has no free slot today." -> the card shows the next available day.
- "This sample is still in the lab." -> the pending card repeats the expected day.
- "The nitrate credit is not available until the report arrives." -> the fertilise dialog greys the line and links the pending card.
- "This field has a report older than the crop stage." -> offers a resample with the cost shown.
- Every failed sample request leaves cash untouched.

## Workers and automation

- Taking the sample may be a short work order; the card names the assigned hand and the day.
- An automation may remind the player that a report is due, but never applies the credit without the player's fertilise confirmation.
- The plan queue can hold "resample field 3" with the report's age noted.

## Accessibility and comfort

- Pending status is text ("day 3 of 4 business days") plus an icon, never a spinner alone.
- The confidence band is a labelled range; the nitrate credit has its unit and its source report.
- Business days are explained once as "days the lab is open, not calendar days".
- Reduced motion: the progress line updates in place; no pulsing.
- The report drawer is keyboard navigable and returns focus to the inbox card.
- "Composite cost" is explained once as "one price for the whole sample, not per probe".
- Keyboard path: the fertilise credit line is focusable with its report link, Escape closes the report drawer and focus returns to the inbox card.
- 360 px: the pending progress line and the confidence band wrap without horizontal scroll, the order and resample buttons are 44 px targets, and axe reports no serious/critical violations; the credit line's accessible name includes the amount, unit and source report day, matching the visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows a lab result takes time and a sample is not the whole field.
- **Likely misconception:** "The credit is available as soon as I order the test." The pending card and the greyed credit line show the wait.
- **First success:** ordering a sample and seeing the nitrate credit appear in the fertilise dialog after the report lands.
- **Teaching order:** what a soil test is -> what it costs -> how long it takes -> what the report says -> when the credit applies -> how to use it.
- **Safe practice:** Practice mode with a one-day turnaround and free samples.

## Usability risks

- **The credit is assumed before the result** - prevention: the credit line is greyed with the pending day; recovery: the report link explains availability.
- **A noisy reading is treated as exact** - prevention: conditions and confidence are on the report; recovery: the scout comparison shows the spread.
- **A stale report is used for a later crop** - prevention: age is beside the value and the fertilise dialog warns; recovery: one click resamples.
- **Trust risk: a pending sample looks like a finished report** - prevention: the pending card shows no value and a clear status; recovery: the availability check is one click away.
- **A missing value read as zero** - prevention: a pending sample shows "no value yet", never "0 kg N/ha"; recovery: the credit line stays greyed with the available day.
- **A disabled credit line with an invisible reason** - prevention: the greyed line says "available when the day-14 report arrives" and links it; recovery: one click opens the pending card.
- **Dialog trap in the report drawer** - prevention: Escape closes it and focus returns to the inbox card, plus a visible close button; recovery: reopen from the pending card.
- **Mobile overflow in the conditions table** - prevention: conditions become stacked labelled rows at 360 px.

## Emotional experience and pacing

- **Before:** the mild gamble of taking a sample.
- **During:** a patient wait with a visible clock.
- **After:** the pleasure of a report that arrives and a credit that actually changes the rate.
- **Peak and ending:** the peak is the report landing the day before a fertiliser decision; the ending is a field with a fresh, honest reading. Remove the suspicion that the game is holding back the number for drama.

## Juice and feedback moments

- **Sample sent** (level 1): the bag is logged and the pending card appears; reduced motion: card appears; sound: none.
- **Report arrives** (level 2): the inbox card flips to ready with the reading; reduced motion: static flip; sound: a soft lab bell, opt-in.
- **Credit applied** (level 2): the nitrogen rate adjusts with the credit line highlighted once; reduced motion: static highlight; sound: none.

## Open questions

- Should students see the sampling conditions before or after the report?
- Is a business-day count clearer than a calendar date for the wait?
- How old should a report get before the game forces a resample?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A pending sample shows no value until its available day.
- [ ] The report shows the sampling conditions, confidence and age.
- [ ] The nitrate credit appears only after the report is available and cites it.
- [ ] Different sampling conditions visibly change the reported reading.
- [ ] No raw sample id, tool name or JSON appears on the lab card, pending card or report drawer.
- [ ] The pending card shows a day count and no numeric value before the available day; it says "day unknown" when the lab publishes no turnaround.
- [ ] The nitrate credit line carries its unit, its source report day and a link, and the fertilise rate previews the nitrogen rate before and after the credit.
- [ ] The report drawer works at 360 px with no horizontal overflow and closes on Escape with focus returned to the inbox card.
- [ ] A test names the latency rule: the credit is absent before the available day and present after it.

## Core dependencies (out of scope)

- Turnaround, business-day arithmetic, interpolation, sampling uncertainty and the nitrate credit are engine-owned; the UI displays them and never estimates a missing value.
- Whether the credit reaches a fertiliser rate is an engine decision path; the UI shows the credit it is given and its source.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
