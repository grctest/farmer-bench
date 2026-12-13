# Controlled-drainage-retention farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/67-controlled-drainage-retention-farmer.md`. Focus: the Guided Farm experience of managing a tile outlet that holds water back and decides when a field reopens after rain.

## Player fantasy

You own the valve on the ditch side of your tiles, and you can choose: hold the rain in the field, or let it out and get back to work. You want to feel the real trade - retained water feeds the crop and keeps nutrients on the farm, but a field that will not drain stays shut and the window closes. The fantasy is being the steward of a water balance you can see, with a field that reopens sooner when you manage the outlet well.

## Goals

- **Make the outlet a visible control:** outlet mode (open, blocked, controlled), days blocked, drainage coefficient and trafficability on the field card.
- **Show retention as a bounded, growing share:** retained rainfall as a percentage that grows with days blocked and caps at the engine's bound, never an unbounded mystery.
- **Connect management to physics:** blocking changes the daily water balance on the next tick, and the field moisture answer visibly.
- **Make reopening a consequence:** trafficability follows the retained water, so field work is genuinely delayed and the work window reflects it.
- **Teach the trade:** retention is not free - the season shows work-window cost against the water and nutrient saved.

## Where it appears

- **Guided Farm:** the Field card's Drainage block (outlet mode, blocked days, retained share, coefficient, trafficability), the Outlet control in the field plan, the work-window chip, and the inbox notice after a blocked spell.
- **Manual:** the water-operations tool forms for block, unblock and read, plus the tile system detail (design coefficient, condition, outlet state).
- **AI cockpit:** the job view lists each outlet call, the coefficient before and after, the field water delta on the next tick, the trafficability change and any refusal.

## Core loop

1. **Notice** the field after rain: water is being held, the retained share has climbed, and the work-window chip says the field is shut.
2. **Choose** to keep holding for the crop, or open the outlet to drain and reopen.
3. **Confirm** the outlet change with a preview: the coefficient, the expected drying days, and the retained water given up.
4. **See** the next day's field card: moisture down, trafficability improved, the work window open.
5. **Plan** the next hold for the dry stretch, and read the season's retention-versus-window summary.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read drainage | Field card > Drainage | Field picker | Outlet mode, days blocked, retained share %, effective coefficient mm/day, trafficability and reason |
| Block the outlet | Field plan > Outlet | Field | Days blocked starts counting; retained share begins to grow; the work-window forecast updates |
| Unblock the outlet | Field plan > Outlet | Field | Coefficient returns toward design; the field drains; trafficability recovers per the tile gain |
| Read the work window | Work-window chip | Field, operation | Whether the operation is allowed today, why not, and the next likely open day as an estimate |
| Inspect the tile system | Field card > Tiles | Field | Design coefficient, condition, outlet state, and any asset service derate from a failed ditch or culvert |
| Review the season | Field card > Season | - | Retained water days, work-window days lost, and the crop's response |

## Screens and panels

- **Drainage block:** outlet mode as a switch with words, "Blocked 4 days", the retained share as a bar with its cap, the effective coefficient in mm/day against the design value, and trafficability as a pill with the engine's reason.
- **Outlet confirmation:** "Holding water for 4 more days keeps an estimated 38% of rainfall, but the field stays closed to machinery. Open now to drain in about 2 days."
- **Work-window chip:** a calendar strip with today, the operation, and the blocked days marked with icons.
- **Tile detail:** design coefficient, condition %, and an asset derate row if a ditch or culvert has failed, with a link to repair.
- **Empty state:** "This field has no tile system. Install drainage to manage its outlet."

## Feedback and consequences

- **Before commitment:** the current retained share, the projected share if held, the coefficient change and the estimated days to trafficability.
- **After commitment:** the next tick's field moisture, the trafficability change, and a journal line naming the outlet action and the field.
- **Warnings:** a wet stretch forecast while the outlet is blocked, work queued on a closed field, and a retained share near its cap (holding longer adds little).
- **Never hide:** that retention is bounded, that the work window is the cost, and that a blocked outlet is not the same as a broken tile.

## Progression and unlocks

- **New player:** a drained field with a simple open/closed switch and the trafficability pill.
- **Mid game:** controlled mode, the retained-share bar, and the work-window chip integrated with orders.
- **Later:** asset condition and repair, multi-field outlet planning, and the season summary of retention benefit against lost window.

## Failure and recovery

- "The field is too wet for this operation. The outlet is blocked; open it to drain."
- "Work order paused: the field is not trafficable. Next likely open day is estimated at Day 148." -> The chip shows the estimate and the reason.
- "The outlet is already open." -> The card shows the current mode instead of an error.
- "A failed culvert is reducing drainage. Repair it to restore the design coefficient." -> The tile detail links to the repair order.
- Every refusal stays in the journal with the reason and the next valid action.

## Workers and automation

- Outlet changes and tile repairs are work orders with crew and hours; the queue shows a blocked field holding queued work.
- Automation can open the outlet ahead of a scheduled operation, and the plan queue shows the automatic change with its reason and the option to cancel.

## Accessibility and comfort

- Keyboard path: Field card -> Outlet switch -> confirm, focus restored.
- Outlet mode is words plus icon, not a colour; retained share always shows the number and the cap.
- Units: mm/day for the coefficient, % for retention, days for the block counter.
- Reduced motion: the moisture bar settles instantly and the work-window strip does not animate.
- "Retention", "coefficient" and "trafficability" are explained once in plain language.

## Player mental model and learnability

- **Prerequisites:** the student knows fields drain through pipes, and wet soil blocks machines.
- **Likely misconception:** "Blocking the outlet saves water with no cost." The correction: the retained share is capped and the field stays closed to work - the card shows both sides at once.
- **First success:** blocking for two days, seeing the retained share rise, then opening and watching the field reopen.
- **Teaching order:** read the drainage block -> block -> retained share -> closed field -> open -> reopen -> the work-window cost.
- **Safe practice:** practice mode on a low-value field, with outlet changes free and reversible.

## Usability risks

- **The blocked outlet is mistaken for a broken tile** - prevention: the card separates "outlet blocked by you" from "asset derate" with different rows and icons; recovery: each row links to its own action.
- **The work-window estimate is read as a promise** - prevention: label it "likely open" and show the reasoning (current moisture and the drain rate); recovery: the chip updates each day.
- **Trust risk: the retained share looks like a measurement** - prevention: label it a modeled share derived from days blocked and the cap; recovery: the season summary shows the water actually retained as the fields' moisture history.
- **Holding too long is punished invisibly** - prevention: a warning when the share nears the cap and when queued work is waiting.

## Emotional experience and pacing

- **Before:** a wet field and a closed gate - the player feels the pause in the farm's rhythm.
- **During:** a deliberate hold-or-release decision, calm and consequential.
- **After:** either the quiet satisfaction of a filled soil profile or the brisk relief of an open field.
- **Peak and ending:** the peak is the field reopening the day before the operation; the ending is the season balance of retention against lost window. Remove nagging and red alarms.

## Juice and feedback moments

- **Retained share grows** (level 1): the bar fills another segment and the days-blocked counter ticks; reduced motion: final bar; sound: none.
- **Field reopens** (level 2): the trafficability pill flips to open and the moisture bar drops to its settled value; reduced motion: instant flip; sound: a soft water drain, opt-in.
- **Work order resumes** (level 2): the queued chip moves from paused to scheduled with the machine named; reduced motion: static chip; sound: one engine start, opt-in.

## Open questions

- Is the outlet better as a switch, a three-way mode, or a dial for the retained share?
- How much of the water balance do students need to see before the retained share is believable?
- Should the work-window estimate be a day or a range?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field card shows outlet mode, blocked days, retained share, effective coefficient and trafficability together.
- [ ] Blocking the outlet changes the next day's field water and trafficability, and the player can see the change.
- [ ] The retained share is labelled a bounded model estimate with its cap shown.
- [ ] Queued field work visibly waits on trafficability, with the reason and the next likely open day.
- [ ] A failed asset derate is distinguished from a player-blocked outlet.
- [ ] Where the engine does not publish the derived retention fraction, the card shows the share as "not available" and explains the coefficient instead.

## Core dependencies (out of scope)

- The retention factor, the 0.25 blocked derate, the drainage coefficient and the trafficability gain are engine calibration; the UI displays them.
- The daily field weather tick and tile drainage settlement are engine authority.
- Asset service derates and repair pricing are engine authority.
- Where the derived retention fraction is not published, the UI must not invent one from the coefficient.
