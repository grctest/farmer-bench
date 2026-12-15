# Stale-observation farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/observability/09-stale-observation-farmer.md`. Focus: the Field Imagery experience of telling fresh readings from stale ones before acting, with the refresh or prescription tool always named and sensor confidence shown honestly.

## Player fantasy

You are the farmer holding yesterday's field scan. Some of it is still good, some of it expired this morning, and one reading came from a noisy cheap sensor. You want the card to tell you which is which before you spray, plant or sell - and when a reading is stale, you want the exact button that refreshes it or applies the prescription it still supports.

## Goals

- **Date the reading**: every imagery reading shows when it was taken and the day it stops being valid.
- **Flag stale at the right moment**: a reading is stale only after its valid-until day, never before and never only on the exact day.
- **Name the next tool**: a stale or unusable reading names the tool that refreshes it or applies its prescription.
- **Show confidence**: an installed sensor's noise level is reflected in the reading's confidence, not hidden.
- **Keep it usable**: a fresh reading still supports the prescription action it was bought for.
- **Stay honest**: a field with no reading says so instead of showing an empty chart.

## Where it appears

- **Guided Farm:** the Field Imagery card on the field drawer, the freshness badge, the valid-until line, the prescription button, the sensor confidence meter, and the imagery alert in the inbox.
- **Guided Farm:** a field-map overlay that dims fields whose latest reading is stale.
- **Manual:** the imagery order form with field picker and revisit band, the prescription form, and the sensor picker showing installed sensors.
- **AI cockpit:** the job view lists each reading with its ordered day, valid-until day, freshness state, sensor and confidence, and the tool named for refresh or application.

## Core loop

1. **Notice** the freshness badge on a field card.
2. **Open** the reading to see ordered day, valid-until day and confidence.
3. **Choose** to use the prescription now, refresh the imagery, or wait.
4. **Confirm** the order or prescription after a preview of cost and days.
5. **See** the new reading's dates and the old alert clear.
6. **Plan** the next scan from the revisit band.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open imagery card | Field drawer | - | Reading with dates, confidence and actions |
| Apply prescription | Imagery card | Prescription | Uses the fresh reading to act on the field |
| Refresh imagery | Imagery card | Revisit band | Orders a new scan and shows its expected valid-until day |
| Inspect confidence | Imagery card | - | Explains sensor noise and what it means for the reading |
| Choose sensor | Order form | Installed sensor | Sets the confidence for the new reading |
| Dismiss alert | Inbox | - | Hides the alert until the next expiry, never the reading |

- Field and sensor are pickers fed by the served context (installed sensors only), never free-text ids; the revisit band is a bounded set of options that defaults to the shortest useful band and previews its cost and valid-until day.

## Screens and panels

- **Imagery card:** field, crop, reading thumbnail, "taken day 120 - valid until day 127", freshness badge and confidence.
- **Freshness badge:** Fresh / Expiring today / Stale, with an icon and the day count.
- **Prescription panel:** what the reading supports, the expected effect, and the button to apply it.
- **Confidence meter:** a labelled bar - "High / Medium / Low confidence" - with the sensor's noise level in plain words.
- **Sensor picker:** installed sensors with their noise level and cost per scan.
- **Empty state:** "No imagery for this field. Order a scan to see crop stress and prescriptions." with the order action.

## Feedback and consequences

- **Before commitment:** the order preview shows cost, expected days to capture and the valid-until day the band implies; the prescription preview shows cost and expected effect.
- **After commitment:** the new reading replaces the old one, and the stale alert clears.
- **Expiry:** the badge flips the phase after the valid-until day and the alert fires; the reading stays visible as stale rather than disappearing.
- **Noise:** a low-confidence reading warns before a prescription is applied and suggests a better sensor.
- **Never hide:** a stale reading, a low confidence, a missing sensor, or a prescription the reading no longer supports.
- **Trust:** dates are the engine's, and confidence is the engine's noise model, never a UI flourish.
- **Deal beside the button:** the order button reads "Order scan - $85, valid to day 134" so the price and the expiry are read together, not separated from the click.
- **Receipt:** after an order or prescription, the card shows a receipt - the new taken and valid-until days, the sensor and confidence, the cost - and keeps the old reading's dates visible until the new one lands.

## Progression and unlocks

- **New player:** one field, one scan, a simple fresh/stale badge.
- **First prescription:** the apply action appears with its preview.
- **Mid season:** multiple sensors and the confidence meter.
- **Later:** revisit bands, the field-map overlay and the season history of scans.

## Failure and recovery

- "This reading expired yesterday." -> the card stays visible as stale with the refresh action and the last-known prescription.
- "That prescription needs a fresher reading." -> the button is disabled with the reason and a refresh shortcut.
- "No sensor is installed." -> the confidence meter shows "sensor not installed" and the order form offers the sensor shop.
- "The scan order failed." -> the old reading remains with its dates and a Retry action.
- Every failed order stays in the journal with its reason.

## Workers and automation

A crew or drone can carry a scan; the card shows who captured it, the sensor used and the hours. Auto-order is opt-in and labelled, and every automatic scan appears with the same dates and confidence as a manual one.

## Accessibility and comfort

- The card and its actions are keyboard reachable; the field picker supports typed search.
- Freshness and confidence use icon plus text plus number, never color alone.
- Dates and day counts use tabular figures.
- Reduced motion removes the thumbnail cross-fade; the new reading simply appears.
- "Revisit band" is explained as "how long this scan stays useful" on first use.
- At 360 px the imagery card stacks thumbnail, dates, badge and actions in one column with no horizontal overflow, and the prescription and refresh buttons keep 44 px targets.
- Axe is clean (no serious/critical) with the confidence meter present; the badge's accessible name reads "Stale - 2 days past valid-until" and matches its visible text, not only its color.

## Player mental model and learnability

- **Prerequisites:** the student knows a reading can go out of date and that sensors vary in quality.
- **Likely misconception:** "A scan is good forever." The valid-until line and the stale badge teach that imagery has a short life, and the revisit band explains why.
- **First success:** refreshing an expired scan and applying the prescription it unlocks.
- **Teaching order:** fresh reading -> valid-until date -> stale alert -> refresh -> confidence -> sensor choice.
- **Safe practice:** practice mode; ordering a scan costs in-game money but never changes the field.

## Usability risks

- **A stale reading is used as if fresh** - prevention: the badge and the disabled prescription explain the expiry; recovery: refresh from the card.
- **The stale alert fires too late or too early** - prevention: the valid-until day is always visible; recovery: the alert history shows when it fired and why.
- **Low confidence looks like a precise number** - prevention: the confidence meter is qualitative plus a plain explanation; recovery: inspect the sensor and rescan.
- **Trust risk: a prescription is applied from a noisy reading** - prevention: a warning and a better-sensor suggestion before applying; recovery: the field history shows the outcome.
- **A missing sensor reads as low confidence** - prevention: the meter says "sensor not installed", never "Low", and the order form offers the sensor shop; recovery: install a sensor and rescan.
- **Dismissing the alert hides the reading** - prevention: dismiss hides only the alert until the next expiry while the card keeps its stale badge; recovery: the inbox history re-shows it.

## Emotional experience and pacing

- **Before:** the slight uncertainty of holding old information.
- **During:** clarity - dates, confidence and one next action.
- **After:** confidence when the reading is fresh; patience when it is not.
- **Peak and ending:** the peak is spotting a stale scan before a wasted spray; the ending is the field drawer with a fresh reading and a clean alert list. Remove the fear of acting on old data.

## Juice and feedback moments

- **Fresh scan arrives** (level 2): the thumbnail settles in and the dates tick to their final values; reduced motion: instant values; sound: soft shutter, opt-in.
- **Stale alert** (level 2): the badge flips with a calm amber note; reduced motion: static badge; sound: none.
- **Prescription applied** (level 3): the field overlay updates and the reading stamps "used"; reduced motion: static stamp; sound: quiet chime, opt-in.

## Open questions

- How long should imagery stay valid for a student to still remember why they ordered it?
- Should confidence be a word, a number, or both?
- Is a dimmed map overlay enough to notice staleness, or does every field need an inbox alert?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every reading shows its ordered day and valid-until day.
- [ ] A reading is flagged stale only after its valid-until day, never before or only on that day.
- [ ] A stale or unusable reading names the refresh or prescription tool.
- [ ] Sensor noise reaches the reading's confidence for an installed sensor.
- [ ] A field with no reading shows an order action instead of an empty chart.
- [ ] Applying a prescription from a low-confidence reading warns first.
- [ ] Field and sensor are pickers from the served context; the revisit band is bounded, defaulted, and previews its cost and valid-until day.
- [ ] After ordering, a receipt shows the new taken and valid-until days, the sensor, the confidence and the cost.
- [ ] A missing sensor reads "sensor not installed", not "low confidence", and links to the sensor shop.
- [ ] At 360 px the imagery card has no horizontal overflow and its actions keep 44 px targets.
- [ ] Axe reports no serious or critical violations; freshness and confidence are readable as text, not color alone.

## Core dependencies (out of scope)

- Validity arithmetic and the comparison boundary are engine-owned.
- Imagery order bands, revisit timing and the alert filter are engine simulation.
- Sensor noise and confidence are engine model outputs.
- If a stale alert never names an enabling tool, that is an engine observation fix, not a UI guess.
