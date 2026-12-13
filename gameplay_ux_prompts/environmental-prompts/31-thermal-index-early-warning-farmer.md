# Thermal index early warning farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/31-thermal-index-early-warning-farmer.md`. Focus: the Guided Farm experience of heat and cold indices - seeing THI and wind-chill cross a danger threshold while there is still time to respond.

## Player fantasy

The day is warm and the herd is quiet, but the index is climbing toward the danger band. You want to trust a warning system: see the heat and cold indices as honest numbers, know what each band means for your animals, and act while the warning is still a warning - not a post-mortem.

## Goals

- **See the indices at all**: heat index and wind-chill on the herd card, computed from today's weather, with their danger bands and thresholds in words.
- **Understand each band**: what "caution", "danger" and "extreme" mean for intake, milk and condition, without requiring the player to know THI arithmetic.
- **Act on the flag**: when a danger flag fires, the card offers the response that reduces it, and the response changes the herd state.
- **Deliver in time**: the warning reaches the player the day it can still be answered, and the journal records when each warning fired and when it was answered.
- **Trust the source**: each index is labeled as a weather-derived index, separate from the herd's observed condition.
- **Learn the thresholds**: a season view of days in each band and what the responses bought.

## Where it appears

- **Guided Farm:** the Animals desk thermal card, the Weather strip, the advisory inbox, Danger event cards, and the season recap.
- **Manual:** the herd-status and advisory forms with herd pickers - brief.
- **AI cockpit:** the herd view with both indices, the danger flags and the advisory calls made, with rejected calls and their reason - brief.

## Core loop

1. **Notice** the heat or cold index and its band on the thermal card.
2. **Choose** a response: shade, cooling, shelter, extra bedding, or watch.
3. **Confirm** after a preview of cost and expected index relief.
4. **See** the settled result next day: the index, the band, and the herd response.
5. **Plan** the next stretch from the advisory history and the band calendar.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the indices | Thermal card | - | Heat index, wind-chill, bands and thresholds |
| Respond to heat | Danger card > Shade or cool | Herd, option | Relief and cost previewed; herd state changes |
| Respond to cold | Danger card > Shelter or bed | Herd, option | Warmth and cost previewed; herd state changes |
| Open the advisory | Inbox > Advisory | - | Full advisory text with band, meaning and suggested action |
| Acknowledge | Danger card > Noted | - | The warning is marked answered or declined in the journal |
| Review the season | Season recap > Thermal | - | Days per band and the outcome of responses |

## Screens and panels

- **Thermal card:** two gauges, heat and cold, each with named bands, a threshold tick and today's value; the active one is emphasized.
- **Band legend:** what each band means in one line - "Danger: intake falls, milk can drop, watch water".
- **Danger card:** which index fired, the threshold crossed, the herds affected, and the response buttons.
- **Advisory inbox:** the full text, the day it fired, and whether it was answered.
- **Herd exposure strip:** how many animals are outside, in shade, or housed, so the risk is attached to real stock.
- **Empty state:** "No thermal danger today. Indices are shown on the herd card."

## Feedback and consequences

- **Before commitment**: the index, the band, the expected relief of the response and its cost.
- **After commitment**: journal lines naming the index, the band, the response and the settled outcome; the advisory marked answered.
- **Warnings**: a band crossing, a danger flag with herds exposed, and a warning that has gone unanswered for a day.
- **Never hide**: that an index is weather-derived and not a herd measurement, or that a warning fired after losses began - in that case say so plainly.

## Progression and unlocks

- **New player:** the heat gauge and one herd, with a mild day.
- **Mid game:** the cold gauge, danger flags and the first response decision.
- **Later:** multi-day extremes, both indices in the same week, and the recap of band days.

## Failure and recovery

- "The heat advisory is for today only. Tomorrow's band is a forecast with uncertainty." -> the seven-day strip shows the range.
- "This response is not available: the herd is already housed." -> the card shows the current state and the remaining options.
- "The warning was recorded, but no action was taken: the loss is attributed to the unchecked danger." -> the journal links the warning to the outcome.
- Every refusal stays in the journal with its reason and the next valid action.

## Workers and automation

- Moving stock, running fans and bedding down are work orders with a crew and a phase; the danger card shows who can respond and how soon.
- Advisories can be subscribed to in the inbox; the card shows which are on and which are muted, so a muted danger is a visible choice.

## Accessibility and comfort

- Keyboard path: thermal card -> danger card -> response -> confirm; focus returns to the gauge.
- Bands use names and icons, and the gauge carries a text value; never color alone.
- °C, THI as a plain number with its band name, km/h and cost with tabular figures.
- Reduced motion: gauges snap to their values; shimmer and snow are decorative and can be off.
- Plain words: "heat index", "wind-chill" and "danger band" are explained once, with a short "what it means for the herd" line.

## Player mental model and learnability

- **Prerequisites:** heat and cold stress animals, and shade, wind and bedding change how they feel.
- **Likely misconception:** that an index is a herd health score - students will read a THI number as the animal's condition. The card separates the index (weather) from the herd response (observed) and says so.
- **First success:** responding to a danger flag and seeing the gauge fall a band the next day with the herd holding.
- **Teaching order:** heat gauge -> band meaning -> response -> cold gauge -> danger flags, by doing through one week.
- **Safe practice:** Practice mode with a small herd and previewed responses; warnings can be acknowledged without cost.

## Usability risks

- **A danger flag has no action beside it** - prevention: every flag card carries at least one enabling response or says why none exists; recovery: the inbox keeps the flag until answered.
- **The index is read as certain** - prevention: label it as derived from today's weather, and show tomorrow as a band; recovery: the seven-day strip shows the range.
- **Heat and cold warnings collide in one message** - prevention: separate cards per index with their own bands; recovery: the advisory inbox lists each with its day.
- **A warning is missed in a long notice list** - prevention: danger advisories sort first and are never truncated silently; recovery: "open all" from the card.

## Emotional experience and pacing

- **Before:** calm attention to a warm or cold morning.
- **During:** a clear, answerable tension when the flag fires - what do I do, and can I do it now.
- **After:** relief when the band eases, and a fair accounting when it did not.
- **Peak and ending:** the peak is the response that keeps the herd in the safe band; the ending is the season band calendar. Remove alarm fatigue: few warnings, each actionable.

## Juice and feedback moments

- **Index crosses a threshold** (level 1): the gauge steps into the next named band with the threshold tick passing; reduced motion: band name changes in place; sound: none.
- **Danger flag fires** (level 2): the danger card appears once with the affected herds and the response buttons; reduced motion: static card; sound: one low note, opt-in.
- **Response takes effect** (level 2): the gauge eases and the herd exposure strip updates; reduced motion: final values; sound: none.
- **Season band calendar** (level 3): the year's band days fill in and count, once; reduced motion: static calendar; sound: a short, calm tone, opt-in.

## Open questions

- Should the index be shown as the raw number, a band, or both, for a student audience?
- How many warnings per week can a player answer before fatigue sets in?
- Does the wind-chill band need a different warning cadence from the heat band?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Heat and cold indices appear on the herd card with named bands and thresholds.
- [ ] Each band has a one-line meaning in herd terms.
- [ ] A danger flag is accompanied by an enabling response or a stated reason there is none.
- [ ] Every warning records when it fired and whether it was answered.
- [ ] The index is visually and verbally distinct from the herd's observed condition.
- [ ] A loss after an unanswered warning is attributed to it.

## Core dependencies (out of scope)

- The heat and cold index formulas, danger thresholds and herd effects are engine calibration; the UI displays them.
- The nightly herd pass owns the condition and production outcomes that follow a warning; the UI reports them.
- Weather generation decides the days that drive the indices; the UI attributes them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
