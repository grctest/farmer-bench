# Weather fly lameness farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/27-weather-fly-lameness-farmer.md`. Focus: the Guided Farm experience of seasonal herd health - the hot-month fly pressure, the wet-month lameness pressure, and the shearing and hygiene that actually reduce them.

## Player fantasy

You are the stockperson who reads the calendar and the weather together. The hot months bring flies and the wet months bring lame feet, and you want to feel the season shift under you as you shear, dip and clean at exactly the right time - and then see the herd's condition hold because of it.

## Goals

- **See the seasonal pressure coming**: the month, its heat and wet profile, and the fly and lameness pressure on the herd card before the penalties land.
- **Understand the pressure**: the fly-strike penalty and the lameness penalty are shown as separate, named lines, never one mystery health drop.
- **Act with the right tool**: shearing, footbath and barn hygiene each show their relief, cost and duration, and each changes the herd state when done.
- **Time the shearing**: the heat recovery share is shown so the player sees what shearing buys in a hot month.
- **Keep condition honest**: body-condition drift is attributed to managed or unmanaged pressure, with the trend visible.
- **Learn the year**: the season recap compares a managed and an unmanaged stretch.

## Where it appears

- **Guided Farm:** the Animals desk health card, the husbandry panel, the footbath and shearing dialogs, the Weather strip, Health event cards, and the season recap.
- **Manual:** the husbandry, footbath and shearing forms with herd pickers - brief.
- **AI cockpit:** the herd health view with pressure, penalty and actions taken, calls made and rejected with reason - brief.

## Core loop

1. **Notice** the month's heat or wet signal and the fly or lameness pressure on the health card.
2. **Choose** to shear, dip the footbath, clean the barn, or schedule it for later.
3. **Confirm** after a preview of cost, relief and how long it lasts.
4. **See** the settled pressure and condition next day, with the penalty line if it landed.
5. **Plan** the next month's maintenance from the journal and the condition trend.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the health day | Health card | - | Month, heat and wet signal, fly and lameness pressure, condition trend |
| Shear the herd | Husbandry panel > Shear | Herd, crew | Heat and fly relief active for a period; cost previewed |
| Dip the footbath | Husbandry panel > Footbath | Herd, solution, herd membership | Lameness relief for the herd currently opted in |
| Clean the barn | Husbandry panel > Clean | Barn, crew | Hygiene raised; lameness and disease pressure reduced |
| Schedule maintenance | Husbandry panel > Plan | Action, day | A queued work order with its wait-on reason |
| Read the penalty | Health event card | - | Which penalty fired, its size and the pressure behind it |
| Review the season | Season recap > Health | - | Managed versus unmanaged pressure and condition |

- Shear takes a herd picker and a crew picker with cost and hours previewed; the footbath solution is a select with its cost per dip, and herd membership is a multi-select that defaults to none and marks each herd already in the programme.
- Scheduling takes the maintenance action and a day picker bounded to the next 30 days; relief is stated as days remaining, never as a bare date.

## Screens and panels

- **Health card:** month and its heat/wet profile in words, fly pressure and lameness pressure as two meters with threshold ticks, and the condition trend arrow.
- **Husbandry panel:** shear, footbath and barn hygiene as rows, each with "now" status, last done, relief left, and the button that starts it.
- **Footbath dialog:** solution, cost, and a herd list showing exactly which herds are opted into the programme - with a plain warning that opting in starts the whole programme.
- **Shearing dialog:** crew, cost, hours, and the heat recovery share explained as "relief for the hot months, not a permanent cure".
- **Barn hygiene panel:** current hygiene band, what raised or lowered it, and the cleaning cost.
- **Condition strip:** body condition score with a 30-day trend and the note of what is driving it.
- **Empty state:** "No seasonal pressure yet. The health card lights up when the first hot or wet month arrives."

## Feedback and consequences

- **Before commitment**: the pressure level, relief, duration, cost, and for the footbath the exact herds that will be opted in.
- **After commitment**: journal lines naming the herd, the action, the relief and the settled penalty change; cash deltas.
- **Warnings**: pressure near its threshold, relief expiring within three days, a wet month with no footbath scheduled, and condition falling.
- **Never hide**: a penalty's cause, the footbath programme membership, or that relief is temporary.
- **Receipt:** a shearing receipt shows the fleece cleared, the fly relief and its expiry day; a footbath receipt lists every herd opted in and the relief each gained, and a hygiene receipt shows the band before → after.
- **The deal before commitment:** the footbath confirm repeats the exact herd list and the programme warning before it starts, and shearing shows relief in days beside its cost.

## Progression and unlocks

- **New player:** one herd, the pressure meters and shearing in the first hot month.
- **Mid game:** footbath upkeep and barn hygiene through a wet month.
- **Later:** multiple herds with overlapping relief, and a recap that shows what a well-timed programme saved.

## Failure and recovery

- "The footbath is empty. Refill it before dipping." -> the refill action is one click away with cost.
- "This herd is already in the parasite programme: dipping again today adds no relief and can raise penalties." -> the dialog states the current membership and offers to review it instead of repeating.
- "No crew is free for shearing until tomorrow." -> the panel offers to queue it and shows the expected pressure then.
- Every refusal is kept in the journal with its reason and the next valid action.

## Workers and automation

- Shearing, footbath and barn cleaning are work orders with a crew and a phase; the husbandry panel shows who is assigned and what waits.
- Maintenance can be scheduled ahead; the plan chip shows the day and the condition that would cancel it.

## Accessibility and comfort

- Keyboard path: health card -> husbandry panel -> action dialog -> confirm; focus returns to the meter.
- Pressure and condition use words and icons, not only color; the meters carry threshold labels.
- Body condition score, cost and hours with tabular figures; estimates are labeled.
- Reduced motion: meters snap to their values; the fly and dust particles are decorative and can be off.
- Plain words: "fly-strike", "footbath", "hygiene band" and "body condition" are explained once.
- At 360 px the husbandry rows and their dialogs stack in one column with no horizontal overflow; Shear, Footbath and Clean are 44 px targets.
- Axe clean on the health card with the footbath dialog open; each meter's accessible name includes its pressure word and threshold, not just a number.

## Player mental model and learnability

- **Prerequisites:** hot weather brings flies, wet ground is hard on feet, and clean dry shelter helps.
- **Likely misconception:** that dipping the footbath is a one-herd treatment, or that relief is permanent - students will underestimate both the programme scope and the decay of shearing relief. The dialog membership list and the relief countdown exist to correct this.
- **First success:** shearing in a hot month and watching the fly pressure meter fall with the relief shown.
- **Teaching order:** month signal -> pressure meters -> shearing -> footbath -> hygiene -> condition, by doing through one season.
- **Safe practice:** Practice mode with a small herd; actions are previewed and a footbath programme can be reviewed before more herds are added.

## Usability risks

- **Dipping opts more herds into the programme than intended** - prevention: the dialog lists every herd that will be opted in, and the default is none; recovery: the programme membership panel allows review before the next dip.
- **The penalty is blamed on the wrong pressure** - prevention: separate fly and lameness lines with their sources; recovery: the event card shows each and links to the herd record.
- **Relief expiry is missed** - prevention: a countdown and a warning three days before; recovery: the schedule action is on the card.
- **A condition drop is read as random** - prevention: the condition strip names its driver; recovery: the history shows managed versus unmanaged periods.
- **A herd already in the footbath programme is offered again with no explanation** - prevention: it appears disabled with "already opted in - another dip adds no relief"; recovery: the dialog offers to review membership instead of repeating.
- **A scheduled maintenance looks done** - prevention: the plan chip says "queued" and the husbandry row keeps its "now" status until the work order runs; recovery: the queue shows the day and a cancel.

## Emotional experience and pacing

- **Before:** seasonal awareness - the calendar says what is coming.
- **During:** purposeful maintenance, with a spike of decision when a penalty is near.
- **After:** quiet satisfaction when condition holds, and an honest reckoning when a month was missed.
- **Peak and ending:** the peak is the hot month survived with the herd in good condition; the ending is the year's health recap. Remove guilt-tripping: show the cost of a miss as a lesson, not a scolding.

## Juice and feedback moments

- **Pressure meter crosses a threshold** (level 1): the meter steps and the threshold label turns to "near", with the driver named; reduced motion: label changes in place; sound: none.
- **Shearing completes** (level 2): the fleece badge clears and the fly meter eases; reduced motion: badges and final values; sound: soft clippers, opt-in.
- **Wet month ends** (level 3): the recap counts the lame-free days and the dips done, once; reduced motion: static recap; sound: a low, steady tone, opt-in.

## Open questions

- Should the pressure meters be one combined herd-health score or always two?
- How long should shearing relief last before it feels like a chore rather than a strategy?
- Is the footbath better taught as a herd action or a farm-wide programme?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Fly pressure and lameness pressure appear as separate named lines with their drivers.
- [ ] Shearing shows its heat and fly relief and how long it lasts before confirmation.
- [ ] The footbath dialog lists every herd that will be opted into the programme before it is confirmed.
- [ ] Barn hygiene shows its band and the effect of cleaning.
- [ ] A penalty event names its pressure, its size and the herd.
- [ ] Condition drift is attributed to managed or unmanaged pressure.
- [ ] Herd, crew, solution and day are pickers; the footbath herd membership is a multi-select that lists every herd it will opt in before confirm.
- [ ] Shearing shows relief duration in days and its cost on the preview, and the receipt records the expiry day.
- [ ] A disabled footbath or shearing option states its reason and links to the enabling action.
- [ ] At 360 px the health card and dialogs have no horizontal overflow, and the pressure meters' names include their values and thresholds.
- [ ] Axe reports no serious or critical violations with the footbath dialog open.

## Core dependencies (out of scope)

- The husbandry penalties, shearing relief, heat recovery share, hygiene effects and condition drift are engine calibration; the UI displays them.
- The nightly herd pass owns pressure, penalties and condition; the UI previews and reports.
- Weather decides the hot and wet months; the UI attributes them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
