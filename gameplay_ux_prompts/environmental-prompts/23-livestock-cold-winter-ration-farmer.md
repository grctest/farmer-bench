# Livestock cold winter ration farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/23-livestock-cold-winter-ration-farmer.md`. Focus: the Guided Farm experience of a cold snap - seeing the raised feed demand, bedding and housing need, and the wind-chill danger before it costs animals.

## Player fantasy

The first hard frost is in the forecast and the herd is suddenly eating like it is twice its size. You want to feel like a winter stockman: read the wind-chill, raise the ration for the species you keep, bed the stock down, get them under cover, and watch the reserves hold - then see the season prove that preparation was not wasted.

## Goals

- **See winter pressure against supply**: the cold forecast and wind-chill beside feed and bedding reserves and housing capacity, so the shortfall is visible days ahead.
- **Feed to the cold**: the species cold uplift is added to demand honestly, and the herd card explains why the ration went up.
- **House and bed**: winter housing and bedding allocation are real actions with capacity, cost and a settled effect, not notices.
- **Respect wind-chill**: the stress index and its dangerous threshold surface before any mortality, with the action that reduces them still available.
- **Keep reserves honest**: cover days are shown per feed and bedding, and a shortage is a warning with a plan, not a surprise death.
- **Learn the winter**: a season recap that shows whether preparation changed the outcome.

## Where it appears

- **Guided Farm:** the Animals desk winter card, the Feed tab and its ration panel, the Housing panel, the bedding row, the Weather strip with wind-chill, Cold event cards, and the season recap.
- **Manual:** the herd, ration, housing and bedding forms with species and pen pickers - brief.
- **AI cockpit:** the herd view with uplift demand and reserves, calls made and rejected calls with their reason - brief.

## Core loop

1. **Notice** the cold forecast, wind-chill and the herd card's cover days.
2. **Choose** to raise the ration, allocate bedding, move stock into winter housing, or buy feed.
3. **Confirm** after a preview of cost, reserve draw and expected cover.
4. **See** the settled result next day: consumption, condition, stress level and any loss.
5. **Plan** the next cold snap from the journal and remaining reserves.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the cold day | Herd card > Winter | - | Low temperature, wind-chill, stress level and dangerous-threshold marker |
| Raise the ration | Feed tab > Winter ration | Herd, species, ration, amount | Winter ration with the cold uplift shown as a line, then booked |
| Allocate bedding | Housing panel > Bedding | Pen, type, quantity | Bedding consumed daily; warmth and cost previewed |
| Move to winter housing | Housing panel > Place | Herd, pen | Capacity and shelter checked; the herd is moved and the change settles |
| Buy reserves | Feed tab > Buy feed | Feed, quantity | Cash spent, reserves raised, cover days updated |
| Answer a cold alert | Cold card > Alert | Herd, choice | Shelter, extra feed or accept; the choice is journaled |
| Review the winter | Season recap > Winter | - | Prepared versus unprepared days and the mortality line |

- Housing and ration controls: the pen is a picker showing capacity, occupants and warmth (`Barn A · 32 of 40 · sheltered`), the herd is preselected from the winter card, bedding quantity and ration amount are bounded steppers with units defaulted to the day's need, and the buy dialog shows the price per unit and the reserve it will add.

## Screens and panels

- **Winter card:** temperature and wind-chill, a four-step cold-stress gauge with the danger threshold marked, and the herd's current stress level.
- **Reserve strip:** feed, bedding and water in days of cover at today's demand, each with its daily draw and a "raised by cold" tag when uplift applies.
- **Ration panel:** normal requirement, cold uplift by species, total offer, and the cost of the extra.
- **Housing panel:** pens with capacity, current occupants, warmth rating and bedding status; a pen that is full says so.
- **Bedding row:** daily consumption, days left, and the winter bedding multiplier explained in one line.
- **Cold event card:** what the snap did, what preparation was in place, and what it changed.
- **Empty state:** "No cold pressure yet. The winter card appears on the first freezing day."

## Feedback and consequences

- **Before commitment**: uplift demand, reserve draw, remaining cover, housing capacity and the wind-chill danger line.
- **After commitment**: journal lines naming the day, the herd, the action and the settled consumption or stress change; cash and inventory deltas on purchases.
- **Warnings**: reserve below three days, dangerous wind-chill with no shelter assigned, and bedding exhausted in a pen that still houses stock.
- **Never hide**: that uplift is a demand, not a guarantee of consumption; that housing capacity is finite; or that an animal died of cold and what was in place that day.

- **In-dialog receipt:** a housing move, a bedding allocation or a feed purchase ends on a receipt inside the dialog - the pen, the quantity, the cost posted and cover days before -> after - with "Do another" and "Done".

## Progression and unlocks

- **New player:** one herd, one pen, the winter card and a small uplift on the first frost.
- **Mid game:** species-specific uplifts, bedding and housing allocation for several pens.
- **Later:** multi-week cold snaps, reserve planning across feed types, and the recap that compares winters.

## Failure and recovery

- "The barn is full: 40 of 40 places are taken." -> the panel lists occupants and offers to move another herd out, with its exposure shown.
- "Bedding stock is empty. Buy bedding or reduce the allocation." -> the buy action is one click from the refusal.
- "The herd is already on the highest winter ration. Consider extra feed or shelter instead." -> links to both.
- Every refusal is kept in the journal with its plain reason and the next valid action.

## Workers and automation

- Daily winter chores - feeding, bedding, water check, moving stock - are work orders with a crew and a phase; the crew panel shows who is assigned and what is skipped.
- Heated water and extra feeding are tasks that can be queued; if the engine assumes heated water in confined housing, the UI must label that assumption instead of showing a silent benefit.

## Accessibility and comfort

- Keyboard path: winter card -> ration or housing panel -> confirm; focus returns to the card.
- Wind-chill, stress level and danger carry text and an icon, not color alone.
- °C, km/h, kg and days with tabular figures; estimates are marked.
- Reduced motion: the stress gauge snaps to its value; falling snow is decorative and can be off.
- Plain words: "wind-chill", "uplift" and "cover days" are explained once on first use.

- The winter card, reserve strip and housing panel fit 360 px with no horizontal overflow, and pen rows keep 44 px targets.
- Axe serious/critical clean on the Animals desk with the housing panel open; the stress gauge's accessible name is its level and the danger threshold in words, and reserve days are announced as "4 days of feed cover", not as bar length.

## Player mental model and learnability

- **Prerequisites:** animals burn more energy when cold, need dry bedding, and can be harmed by wind-chill.
- **Likely misconception:** that cold only means "feed a bit more" - students will miss that bedding and shelter change the outcome, and that reserves are consumed silently every night. The reserve strip and the danger gauge are there to make both visible.
- **First success:** bedding down a pen on the first frost and seeing the stress level drop a step, with the bedding cost settled.
- **Teaching order:** cold day -> uplift -> bedding -> housing -> wind-chill danger -> reserves, by doing through one mild snap.
- **Safe practice:** Practice mode with a small herd; actions are reversible within the day and purchases are previewed.

## Usability risks

- **Housing is assumed to be heated when it is not modeled** - prevention: the housing row states exactly what the model assumes (for example heated water) and what it does not; recovery: the detail panel lists the assumptions and any gap is marked unavailable rather than shown as a benefit.
- **The herd status disagrees with the cold card** - prevention: one source per number with a visible label; recovery: a reconciliation line explains any difference between the status summary and the settled herd record.
- **Cover days are read as a promise** - prevention: "at today's demand" in the label, and the cold uplift shown separately; recovery: the projection redraws when demand changes.
- **A dead animal is blamed on disease** - prevention: the mortality line names cold exposure and the shelter in place; recovery: the history tab attributes each loss.

- **A full pen disabled with no visible reason** - prevention: a full pen stays in the picker with "40 of 40 places taken" and the default skips it; recovery: the panel lists occupants and offers a move out.
- **Cover days read as a promise of survival** - prevention: the label says "at today's demand" and the cold uplift is a separate line, so a cold snap visibly redraws the days; recovery: the projection updates the moment demand changes.

## Emotional experience and pacing

- **Before:** watchfulness - the forecast is in and there is time to prepare.
- **During:** steady caretaking, with a real decision when the barn or the bedding runs short.
- **After:** quiet pride when the herd comes through, and a sober accounting when it does not.
- **Peak and ending:** the peak is the coldest night survived with cover in place; the ending is the winter recap. Remove panic: no red flashing, and no loss without a named cause.

## Juice and feedback moments

- **Frost warning arrives** (level 1): the winter card steps in with the wind-chill value and the uplift line appearing; reduced motion: values appear in place; sound: none.
- **Bedding settles** (level 2): the pen badge goes from "dry" to "bedded" and the stress gauge eases one step; reduced motion: badge and final gauge; sound: soft straw rustle, opt-in.
- **Cold snap survived** (level 3): the recap card counts the nights and the animals kept, once; reduced motion: static recap; sound: a low, warm tone, opt-in.

## Open questions

- Should the player see the species uplift as a percent, a kg figure, or both?
- How early can a cold snap be forecast before it becomes noise rather than a warning?
- Should bedding be a daily allocation or a one-off purchase with automatic draw-down?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The winter card shows cold forecast, wind-chill and the danger threshold before losses.
- [ ] The species cold uplift appears as an explicit line on the ration, not folded into one number.
- [ ] Housing capacity and bedding stock are checked and shown before a move or allocation.
- [ ] Reserve cover in days is visible per feed and bedding and redraws when demand changes.
- [ ] A cold-driven loss names its cause and what shelter or feed was in place that night.
- [ ] Housing assumptions (for example heated water) are labeled where the engine assumes them.

- [ ] A housing move, bedding allocation or feed purchase ends in an in-dialog receipt with the pen, quantity, cost posted and cover days before -> after.
- [ ] The pen picker shows capacity, occupants and warmth, and quantities are bounded unit-labelled steppers defaulted to the day's need.
- [ ] A full pen is a disabled option reading "40 of 40 places taken", with a move-out offered.
- [ ] Cover days are labelled "at today's demand" and redraw the moment the cold uplift changes them.
- [ ] The Animals desk at 360 px has no horizontal overflow, the housing panel is axe serious/critical clean, and the stress gauge is announced with its threshold in words.
- [ ] A test names the behaviour: a cold-driven loss names cold exposure and the shelter in place that night.

## Core dependencies (out of scope)

- Cold uplifts, winter rations, bedding multipliers, housing effects, the cold-stress index and mortality are engine calibration; the UI displays them.
- The nightly herd pass owns consumption, condition and mortality; the UI previews and reports.
- Weather generation decides the cold snaps and wind-chill; the UI attributes them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
