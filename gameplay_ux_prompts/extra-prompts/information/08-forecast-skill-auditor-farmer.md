# Forecast-skill auditor - gameplay UX prompt

> Adapted from `prompts/extra-prompts/information/08-forecast-skill-auditor-farmer.md`. Focus: the Guided Farm experience of reading honest forecast intervals, submitting your own forecasts, and seeing a calibration report that covers every variable it promises - weather and price alike.

## Player fantasy

You are the farmer who keeps a weather eye and a market ear. You want to see the forecast as a range, not a false exact number, and you want your own calls - "rain by Thursday", "wheat up by the sale" - to be scored fairly against what happened. A skill report that quietly scores only half of what you predicted would feel like a rigged exam.

## Goals

- **Read intervals honestly:** every forecast shows its range, its source, its confidence and its age.
- **Submit both kinds:** the player can forecast weather and price through the same documented form.
- **Score everything promised:** the calibration report covers every variable the forecast form accepts.
- **Learn calibration:** a short skill summary per variable says whether the player runs wide, narrow, high or low.
- **Use it in a decision:** a forecast can change a planting, spraying or selling choice with a visible reason.
- **Stay honest about gaps:** if a variable cannot be submitted or scored, the form says so instead of silently omitting it.

## Where it appears

- **Guided Farm:** the weather strip on the farm map, the market forecast card at the sale desk, the forecast submission form and the calibration report in the season journal.
- **Manual:** the forecast submission and calibration report forms with a variable picker - brief.
- **AI cockpit:** each forecast call with its interval, and the scored result beside it at settlement - brief.

## Core loop

1. **Notice** the weather strip: a band for today and the week, with an age chip.
2. **Open** the forecast detail and read the interval, source and confidence.
3. **Submit** your own forecast for a variable the form accepts.
4. **Act** on a forecast - plant, spray, hold a sale - with the reason attached.
5. **Wait** for the day to resolve.
6. **Read** the calibration report: your interval against the realized value, per variable.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read an interval | Weather strip | Day | Opens the range, source, confidence and age |
| Submit a forecast | Forecast form | Variable, low, high | Records the player's call for the target day |
| Change a forecast | Forecast form | Variable | Edits before the day resolves |
| Use in a decision | Field or sale card | Forecast | Queues the action with the forecast cited |
| Open calibration | Season journal | Variable | Shows hits, misses and the interval width trend |
| Filter variables | Calibration report | Weather/Price | Narrows the report to a scored family |

- **Control specificity:** the variable is a select of accepted variables with their units; low and high are number inputs with unit chips and steppers; the target day is a bounded day picker defaulting to the next unresolved day.
- **Bounds, units, defaults:** low and high are bounded to the variable's engine range, default to the current published interval, and low must stay below high; the preview echoes the claimed interval in the variable's unit before submission.
- **Picker over id:** the variable is chosen by its farmer word (rain, temperature, wheat price), never a code, and a forecast cited on a work order carries that word and the interval.

## Screens and panels

- **Weather strip:** today, a three-day band and a week band, each with a source and an age chip; the band is drawn as a range with labelled ends.
- **Market forecast card:** the price range for the next sale day with a "thin market" or "wide range" note when the interval is wide.
- **Forecast form:** variable picker, low and high inputs with units, the target day and a preview of the interval the player is claiming.
- **Calibration report:** one row per variable with a hit count, an average miss, a width trend and a plain verdict ("you run narrow on rain").
- **Empty state:** "No forecasts scored yet. Submit a call and come back after the day resolves."
- **Unavailable state:** "Price forecasts are not scored in this season. Weather forecasts are still accepted."

## Feedback and consequences

- **Before commitment:** the form shows the interval the player is claiming and the day it will be judged.
- **After commitment:** a journal line "Forecast rain 4-9 mm for day 22" and a pending chip in the report.
- **At resolution:** the report shows the realized value, whether the interval covered it, and how wide the miss was in units.
- **Warnings:** "This interval is very narrow for a five-day forecast" and "This variable has only two scored samples".
- **Never hide:** the source, the confidence, the age, or the fact that a forecast is an estimate.
- **In-dialog receipt:** after submitting, the form keeps a receipt - variable, interval with units, target day and when it will be scored - with a "Submit another" action; the calibration row keeps the realized value and the miss in units.
- **The deal is visible before commitment:** the form previews the interval claimed, the target day it will be judged and the width warning when the range is unusually narrow, above Submit.

## Progression and unlocks

- **New player:** only the weather strip, with the band explained in place.
- **Early:** the submission form opens for rain and temperature.
- **Mid:** the price forecast card appears with the first sale day.
- **Later:** the calibration report groups variables and shows a season-long skill trend.

## Failure and recovery

- "That variable is not available for submission." -> the picker names what is available and the honest gap.
- "Your low is above your high." -> the form swaps or asks the player to fix it, without losing the entry.
- "This forecast was submitted after the day started." -> it is kept as a note but not scored, and the form says so.
- "The calibration report has no price rows because price forecasts were never scored." -> a plain gap statement, not an empty table.
- Every rejected submission keeps the player's input for editing.

## Workers and automation

- No crew is involved in forecasting; it is the player's own judgment.
- An automation may show the current interval on a field card, but it never submits or edits a forecast.
- The plan-queue chip can carry "check forecast before spraying" as a reminder, with the source and age of the last forecast.

## Accessibility and comfort

- Interval bands are text first ("6 to 11 mm, likely"), with the drawing as decoration.
- Hit and miss use words plus icons, never red/green alone.
- Units are always shown; the same variable uses the same unit in the form and the report.
- Reduced motion: the band does not animate between days; it updates in place.
- The form is keyboard friendly, with the low and high fields grouped and error text tied to each.
- "Calibration" is explained once as "whether your ranges matched what actually happened".
- Keyboard path: weather strip -> detail -> forecast form -> low -> high -> Submit, with error text tied to each field and focus moved to the first invalid one.
- At 360 px the weather strip and form stack in one column with no horizontal overflow; low/high steppers and Submit are 44 px targets; axe reports no serious or critical violations with the form open.

## Player mental model and learnability

- **Prerequisites:** the student knows a forecast is a range of possibilities, not a promise.
- **Likely misconception:** "A narrower forecast is a better forecast." The report shows that narrow calls can be confident and wrong; calibration is about coverage, not width.
- **First success:** submitting one rain forecast and seeing it scored the next day.
- **Teaching order:** read a band -> submit a band -> see it scored -> read the skill summary -> adjust the next call.
- **Safe practice:** Practice mode with a compressed week and unlimited free forecasts.

## Usability risks

- **A band is read as an exact prediction** - prevention: the band is drawn as a range and labelled "estimate"; recovery: the detail shows the last five outcomes.
- **A skill score is trusted after two samples** - prevention: the report shows the sample count beside every score; recovery: low-sample rows are marked "provisional".
- **The report silently omits a promised variable** - prevention: the report lists every accepted variable, with an honest "not scored" state for gaps; recovery: the form and report link to each other.
- **Trust risk: the player assumes price forecasts are scored because they can be typed** - prevention: the form disables or labels an unscored variable; recovery: the report states the gap plainly.
- **A missing realized value is read as a perfect hit** - prevention: an unresolved day shows "not scored yet", never a hit tick or a zero miss; recovery: the report fills when the day resolves.
- **A price variable is disabled with no reason** - prevention: an unscored variable stays in the picker marked "not scored this season" instead of silently disappearing; recovery: the report's gap statement explains it.

## Emotional experience and pacing

- **Before:** the competitive itch of a call to make.
- **During:** weighing a range - too wide feels cowardly, too narrow feels bold.
- **After:** the small sting or glow of a scored guess.
- **Peak and ending:** the peak is a bold interval that lands; the ending is a skill summary that reads like a personal almanac. Remove the feeling that the game scores some variables and quietly ignores others.

## Juice and feedback moments

- **Forecast scored** (level 2): the interval collapses onto the realized marker with a hit or miss tick; reduced motion: static marker; sound: a soft tick, opt-in.
- **Skill milestone** (level 3): five scored calls in a variable earn a small almanac badge; reduced motion: static badge; sound: a short chime, opt-in.
- **Wide-range warning** (level 1): the band's ends pulse once when the range is unusually wide; reduced motion: a static note; sound: none.

## Open questions

- Should students submit intervals or pick from preset bands?
- How many scored samples before a skill label stops being "provisional"?
- Is price forecast skill best shown beside the sale desk or in the season report?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every forecast shows its source, confidence and age.
- [ ] Weather and price forecasts can both be submitted wherever the docs promise them.
- [ ] The calibration report scores every variable the form accepts, or states the gap honestly.
- [ ] A forecast used in a decision is cited on the resulting work order.
- [ ] No variable code, day id or raw tool name appears on the strip, form or report; variables read as farmer words with units.
- [ ] Low and high are bounded, unit-labelled and defaulted from the current interval, and the claimed interval is previewed before submission.
- [ ] The calibration report lists every accepted variable with either a score or an honest "not scored" state.
- [ ] A submission after the day started is kept as a note, not scored, and the form says so before Submit.
- [ ] At 360 px the strip and form have no horizontal overflow, targets are 44 px, and axe is clean with the form open.

## Core dependencies (out of scope)

- Forecast intervals, calibration scoring and the accepted variable set are engine-owned; the UI displays them and never computes its own skill score.
- If the engine does not score price forecasts, the UI shows an honest gap rather than a fabricated score.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
