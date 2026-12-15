# Smoke-and-bees farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/40-smoke-and-bees-farmer.md`. Focus: the Guided Farm experience of smoke days, work-window restrictions and honey taint.

## Player fantasy

The sky turns amber and the whole farm smells of a distant fire. You want to be the beekeeper who reads the smoke, closes the work window in time, and keeps the honey clean - then opens up again when the air clears.

## Goals

- **See smoke:** smoke days, the work-window restriction and the forage restriction at each hive.
- **Understand the window:** why today is restricted - the smoke index, not just "bad weather".
- **Protect forage:** a smoke-restricted day should visibly reduce bee flight or forage.
- **Protect honey:** smoke taint should reach honey grade or an honest taint readout, never a silent maybe.
- **See wildfire events:** a wildfire event should connect to the apiary, not just the grain bins.
- **Avoid grain-only thinking:** smoke damage exists for grain; honey needs its own equivalent or an honest gap.
- **Learn:** the season recap shows smoke days, work lost and any taint.

## Where it appears

- **Guided Farm:** the Weather strip Smoke card, Apiary desk hive cards, the work-window strip and the honey lot list.
- **Guided Farm:** Journal alerts when smoke arrives and when the window reopens.
- **Manual:** `get_apiary_quality`, the work-window form, and `manage_bees harvest` with the window shown.
- **AI cockpit:** the apiary job view with smoke inputs, the work-window call, the honey delta and rejected calls.

## Core loop

1. **Notice** the smoke card: index, restriction level and the forecast.
2. **Choose** to pause outdoor work, harvest now, or feed.
3. **Confirm** with the window state and the taint risk in view.
4. **See** the day: work restricted, forage reduced, honey taint posted or unavailable.
5. **Plan** the reopening: queue the first clear day.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read smoke | Weather strip > Smoke | - | Smoke index, window state, forecast band |
| Check the window | Apiary desk | Hive | Work-window flags and forage restriction |
| Pause work | Work queue | Order | Order held with a reason and the next clear window |
| Harvest | Hive card > Harvest | Hive, frames | Honey with taint status or unavailable |
| Inspect lots | Honey lot list | - | Grade, taint status, source |
| Read the event | Journal > Wildfire | Event | Location, smoke days, apiary effect |
| Review the season | Season recap | - | Smoke days vs honey outcome |

- Frames to harvest are a bounded whole number with a default (all ripe frames), showing frames ripe and frames after on the same row.
- Hive is a picker with each hive's forage state and taint risk beside it; harvesting during smoke requires an explicit "Harvest anyway" with the risk stated, not a silent default.
- The forecast is a band per day with the unit and the smoke scale explained in one line, never a bare point value.

## Screens and panels

- **Smoke card:** index value with its scale, the restriction level in words, a 7-day forecast with an uncertainty hatch, and the work-window state.
- **Work-window strip:** each day as open / restricted / closed with the deciding factor.
- **Hive card:** forage state, smoke exposure and a taint-risk note.
- **Honey lot list:** lot, kg, grade, taint percentage where published, and "unavailable" where not.
- **Wildfire event card:** the event, smoke days expected, and a link to the affected hives.
- **Harvest dialog:** taint risk, grade preview and the window.
- **Empty state:** "No smoke events this season. The work window is open."

## Feedback and consequences

- **Before commitment:** the window state, the taint risk as an estimate, and the harvest consequence.
- **After commitment:** the work result, the forage delta, the honey grade or taint, and journal lines.
- **Warnings:** smoke arriving in 1 day, a harvest planned during smoke, a lot with rising taint, a wildfire event.
- **Never hide:** that the taint number is unavailable if the engine does not publish it, or that smoke restricted the day.
- **The deal is visible before commitment:** the harvest dialog shows the window state, the taint risk as an estimate, the grade preview and the kg involved before the button is pressed.
- **In-dialog receipt:** harvest ends in a receipt stage - kg harvested, grade, taint status or "unavailable", and the lot created - not a dismissive toast.

## Progression and unlocks

- **New player:** one smoke day and the work-window card.
- **Mid game:** forage restriction and honey grade.
- **Later:** wildfire events, multi-day episodes, and the season comparison.

## Failure and recovery

- "Outdoor work is restricted: smoke index above the work limit." -> Queue for the next clear day, or do indoor tasks.
- "Harvesting during smoke may taint the lot." -> Harvest anyway with the risk, or wait.
- "Smoke taint is not published for honey yet." -> Honest unavailable state plus the grade.
- "A wildfire event started upwind; smoke expected for 4 days." -> The card lists the affected hives.

## Workers and automation

- Outdoor work orders pause on smoke days; the queue shows the reason and the reopening forecast.
- The crew panel shows indoor tasks that can still run.
- A "harvest on first clear day" order can be queued, with the auto-timing shown as a chip.

## Accessibility and comfort

- The smoke index has a number, a word level and a scale description.
- Restriction is icon + text, never color or haze alone.
- Taint is a percentage with a label, or the word "unavailable".
- Forecast uncertainty is a range, not a point.
- Reduced motion: no drifting smoke animation by default; the card is static.
- Sound is opt-in; no siren-only alert.
- The smoke card and forecast are keyboard reachable, the harvest dialog returns focus to the hive card, and Escape cancels before harvest.
- At 360 px the 7-day forecast wraps into a vertical list without horizontal overflow, each day's text matching its visible band, and the card passes axe with no serious/critical violations.

## Player mental model and learnability

- **Prerequisites:** smoke comes from fires and can travel far; bees and beekeepers work in windows.
- **Likely misconception:** "Smoke is fine - beekeepers use smoke." A smoker puff is a tool; a smoke day closes the work window and can taint honey - the smoke card distinguishes the two.
- **First success:** reading a restricted day and moving the harvest to the clear window.
- **Teaching order:** smoke day -> work window -> forage restriction -> honey grade or taint -> wildfire events.
- **Safe practice:** Practice mode with a short smoke episode.

## Usability risks

- **Trust risk: the taint risk looks precise** - prevention: an estimate label and the published source; recovery: the lot's grade history.
- **Harvesting during smoke by accident** - prevention: the harvest dialog shows the window and taint risk; recovery: the lot is flagged and can be held.
- **Confusing grain smoke damage with honey** - prevention: separate lot lists and labels; recovery: the honey lot shows its own status.
- **Smoke days read as a bug when work stops** - prevention: the queue names smoke and the reopening forecast.
- **An unpublished taint value reads as zero taint** - prevention: the lot shows the word "unavailable" with the reason, and the grade carries the risk; recovery: the lot status updates when the engine publishes it.
- **A held order is mistaken for a cancelled one** - prevention: the queue chip says "held: smoke" with the reopening day; recovery: Resume puts it back at the top of the clear-day queue.

## Emotional experience and pacing

- **Before:** unease at the amber sky.
- **During:** patience and a little claustrophobia as days close.
- **After:** relief when the air clears; a fair accounting when honey is tainted.
- **Peak and ending:** the peak is the first clear harvest; the ending is the season smoke tally. Remove: the feeling that smoke is invisible or meaningless.

## Juice and feedback moments

- **Smoke rolls in** (level 2): the sky tint deepens and the smoke card rises with the index; reduced motion: card only, no tint animation; sound: a muffled wind, opt-in.
- **Work window closes** (level 1): the strip marks the day restricted and the queue holds; reduced motion: static marks; sound: none.
- **First clear day** (level 3): the smoke card clears and the window strip turns open; reduced motion: static state; sound: a light breeze, opt-in.

## Open questions

- Should smoke taint be tracked per lot or per hive-day of exposure?
- How long should a smoke episode last to be teachable rather than tedious?
- Should the player see the wildfire on the map, or only its smoke?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Smoke days appear with an index, a restriction level and a forecast range.
- [ ] Restricted days are distinguished from open days with the deciding factor.
- [ ] Smoke visibly reduces forage or flight where the engine applies it.
- [ ] Honey taint is shown where published and honestly unavailable where not.
- [ ] Wildfire events connect to the apiary through the smoke card.
- [ ] The season recap accounts for smoke days and honey outcomes.
- [ ] No raw tool name, JSON or lot id appears on a player surface; the harvest dialog shows the window, taint risk and grade preview before commitment and ends in a receipt.
- [ ] The smoke index, forecast band and taint percentage each carry a unit or scale, an estimate label where projected, and "unavailable" where unpublished - never zero.
- [ ] Harvesting during a restricted day cannot happen by default; it needs an explicit acknowledgement with the risk in words.
- [ ] The smoke card and harvest dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a restricted day holds outdoor orders with a reason, and a harvest receipt reports grade and taint status.

## Core dependencies (out of scope)

- Smoke-based work-window computation, wildfire events, forage suppression and honey taint are engine-owned.
- Honey taint exposure in the apiary quality readout, and a honey equivalent of grain's smoke damage, are engine work; until they ship the UI shows an unavailable state.
- Honey grade and settlement remain engine authority.
