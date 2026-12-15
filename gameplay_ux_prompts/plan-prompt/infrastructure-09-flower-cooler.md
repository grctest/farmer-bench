# Flower cooler - gameplay UX prompt

> Adapted from `prompts/plan-prompt/infrastructure-09-flower-cooler.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You cut an armful of zinnias at dawn, carry them into a humming cold room, and they stay crisp until market day. When the power blinks out overnight, you see it in the morning - the bunches you worked for sliding from premium to cull.

## Goals

- Make the cooler a real building the player chooses to build, place and pay for, with capacity measured in bunches.
- Give the player temperature and humidity setpoints whose effect on stored bunch grade is visible.
- Show nightly decay honestly: a warm, crowded or failed cooler loses grade; a cool, humid one holds it.
- Connect decay to money: the florist price follows the stored grade.
- Make the cooler an enabling tool: grading and selling flowers asks for a working cooler and explains why.
- Include running cost, failure, repair and resale so the asset feels owned, not conjured.

## Where it appears

- **Guided Farm:** `Flower cooler` card under `Buildings & works`; a `Store in cooler` verb on the flower harvest; a `Cold storage` chip on flower lots; a `Cooler needed` gate on the florist sale dialog.
- **Manual:** `More tools` -> `Buildings` -> build / inspect / repair flower cooler; `Hold flowers`; setpoint form; storage panel with bunch counts.
- **AI cockpit:** a `Cold chain` monitor with capacity, setpoints, nights held, grade forecast, condition and the model's decisions.

## Core loop

1. **Notice** - a flower lot shows `Grade A - 0 nights held - warm`.
2. **Build or open** - the cooler card shows `0/400 bunches`, `4°C`, `90% RH`, `condition 100%`.
3. **Store** - `Hold flowers` moves the lot in; the capacity bar fills and the lot card reads `Nights held 0`.
4. **Watch the night** - next morning the lot reads `Grade A, 1 night held, decay -0.4`; a power failure raises the temperature and the forecast slides toward B.
5. **Sell or rescue** - the florist dialog shows the grade-based price; the player repairs the cooler before more nights are lost.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build cooler | Buildings & works card | Site, confirm | Posts the construction cost and creates one cooler at condition 100 |
| Set temperature | Cooler card -> Setpoints | °C target | Persists the holding temperature |
| Set humidity | Cooler card -> Setpoints | % RH target | Persists the relative humidity |
| Hold flowers | Flower lot -> `Store in cooler` | Lot, bunches | Moves bunches in when capacity allows |
| Take out | Cooler card -> lot row | Lot, bunches | Removes bunches for sale or grading |
| Inspect | Cooler card | - | Load, setpoints, nights held, condition, next enabling tool |
| Repair | Cooler card -> Repair | Confirm | Restores condition and clears the failure |
| Sell from cooler | Florist sale dialog | Lot | Prices by the stored grade |

- Temperature and humidity are bounded steppers with a unit chip (`°C`, `% RH`), defaulted to the cooler's last good setpoints, with the safe holding band marked; the lot and bunches are pickers showing variety, grade and nights held rather than a lot id, and bunches default to the whole lot.

## Screens and panels

- **Cooler card:** temperature and humidity dials with current vs target, a capacity bar in bunches (`240 / 400`), a condition bar, `Energy $14/day`, `Nights this season`, and a `Sellable` / `Warm` / `Failed` status chip.
- **Bunch lot list:** one row per lot - crop, variety, bunches, grade, nights held, decay per night, `Take out`.
- **Grade forecast strip:** `A -> B in 2 nights -> C in 5` at the current setpoints, recomputed when setpoints change or the cooler fails.
- **Build dialog:** cost, footprint, bunch capacity, expected seasonal energy, and a note that flowers are graded and sold through it.
- **Empty state:** `No cooler yet. Build one to store cut flowers.` with the build button and a short why.
- **Sale dialog gate:** `The florist buys graded bunches. This lot is warm / has no cooler history.` with `Store and cool` as the next step.

## Feedback and consequences

- **Before building:** cost, capacity, footprint and a rough running cost.
- **Before storing:** remaining capacity in bunches, current temperature, and a forecast of grade loss at those setpoints.
- **Each night:** a compact line - lot, nights held, grade before -> after, reason (`warm hold`, `power failure`, `RH low`).
- **On failure:** an Inbox alert, a red status chip and the accelerated decay forecast; the next action is `Repair`.
- **On sale:** a settlement line with grade, discount and final price, so the player can connect the cooler to the check.
- **Never:** silently discard bunches. A full or failed cooler refuses with a specific reason and keeps the lot intact.
- **In-dialog receipt:** storing, taking out, repairing and selling each end on a receipt: bunches before -> after, capacity, grade now, the money line, and `Store another lot` beside `Done`.
- **The deal before the commitment:** the store step shows remaining capacity, the temperature and humidity now against target, and the grade forecast at those setpoints before the lot moves in; the sale step shows the stored grade and the discount applied before the sale is confirmed.

## Progression and unlocks

- Unlocks with the first flower harvest or the `Cut flowers` objective.
- Tutorial 1: build one cooler and store one lot. Tutorial 2: change a setpoint and watch the forecast change. Tutorial 3: repair after a failure.
- Later layers: humidity control, backup power, a second cooler, and a `Cold chain` mastery badge for a whole season with no cull lot.

## Failure and recovery

- `Cooler full (400/400 bunches).` Offers the lot list to sell or move some out.
- `Power is out - temperature rising.` Links to the generator/power panel and shows the decay without it.
- `Cooler failed.` Keeps the bunches visible, shows the spoilage factor and offers `Repair`.
- `No bunches selected.` Keeps the dialog open.
- `The florist will not take cull bunches.` Explains the grades accepted and offers composting or another outlet.
- A rejected action moves no bunches and posts no cash.

## Workers and automation

- A handling crew can be assigned to `Cut and cool`; hours and fatigue show in the action.
- A thermostat automation holds the setpoint when switched on; the player still owns the trade-off between energy cost and grade.
- The AI cockpit shows the model's build, hold, setpoint and repair choices with the grade forecast it saw.

## Accessibility and comfort

- Temperature, humidity and capacity always carry a number and a unit, not just a dial colour.
- Grade chips use letters plus a short word (`A - premium`), never colour alone.
- Dial values can be typed and stepped with arrow keys; the dialog traps and restores focus.
- Reduced motion keeps the forecast strip static; no information is carried by the fan animation.
- On narrow screens the lot table collapses into stacked cards.
- At 360 px the cooler card, forecast strip and sale dialog stack in one column with no horizontal overflow, and the dials, steppers and `Take out` rows keep 44 px targets.
- Axe is clean with the cooler dialog open (no serious/critical); the setpoint fields are named by their visible labels (`Temperature`, `Humidity`) and the `Sellable` / `Warm` / `Failed` chip is announced as text.
- A keyboard-only path reaches build, setpoints, store, take out and repair in that order, and focus returns to the cooler card when a dialog closes.

## Player mental model and learnability

- **Prerequisites:** the student knows cut flowers are graded and sold for a price and that heat speeds spoilage.
- **Likely misconception:** a cooler is a freezer - colder must be better. The card must show the setpoint against the grade forecast, and capacity in bunches as a hard limit.
- **First success:** store one lot and see `Grade A, 1 night held, decay -0.4` the next morning.
- **Teaching order:** build the cooler, store a lot, read the grade forecast, change a setpoint, repair a failure, sell by grade.
- **Safe practice:** a starter cooler with spare capacity so the first lot can be stored, taken out and re-stored without a cull.

## Usability risks

- **Overfilling at 400/400 bunches** - prevention: the store action shows remaining capacity in bunches; recovery: the refusal lists the lots to sell or move out and keeps the lot intact.
- **Missing a power failure overnight** - prevention: an Inbox alert, a red status chip and the accelerated decay forecast; recovery: the card links to the generator panel and offers `Repair`.
- **Trusting the grade forecast as a promise** - prevention: it is labelled a forecast and recomputed when setpoints change or the cooler fails; recovery: the sale dialog shows the actual stored grade and discount before the sale.
- **A missing temperature reading read as cold** - prevention: a sensor gap shows `no reading` with the last known value and its time, never a comfortable default; recovery: the card flags the gap and the forecast widens rather than pretending certainty.
- **A lot that silently drops off the list after a failure** - prevention: failed-cooler lots stay listed with the spoilage factor and a `Repair` action; recovery: the receipt after repair shows which lots were affected and their new grade.

## Emotional experience and pacing

- **Before:** pride at the armful of zinnias and the humming cold room.
- **During:** caretaker attention - dials, capacity, the nightly line.
- **After:** satisfaction at a premium sale, or a fair sting when a warm night slips a lot from A to B.
- **Peak and ending:** the nightly grade hold is quiet drama; the florist settlement line is the ending that connects the cooler to the check.

## Juice and feedback moments

- **Lot stored** (level 2): the capacity bar fills and the lot row appears with `Nights held 0`; reduced motion: instant rows; sound: none.
- **Nightly decay line** (level 1): a compact `A -> B` reason line per lot; reduced motion: same; sound: none.
- **Cooler failure** (level 2): the status chip turns red and the forecast slides toward C; reduced motion: static red chip and values; sound: optional alert with a visual equivalent.
- **Premium sale** (level 3): the settlement line shows grade, discount and final price with the count settling; reduced motion: final price highlighted; sound: none.

## Open questions

- Is capacity in bunches readable to a student, or should the card also show an acre equivalent?
- Should the grade forecast update live while a setpoint is dragged, or only on release?
- How many nights of decay are needed before a grade drop feels earned rather than arbitrary?

## Acceptance criteria

- [ ] A student can build a cooler, store a flower lot and explain why the lot has the grade it does.
- [ ] Capacity in bunches is enforced, and a full cooler refuses with a specific next step.
- [ ] Changing temperature or humidity visibly changes the grade forecast.
- [ ] A failed cooler both blocks selling and speeds spoilage, and repair restores both.
- [ ] The sale price reflects the stored grade and is shown before the sale.
- [ ] Energy cost appears in the journal and the season summary.
- [ ] No path silently discards bunches or mints a cooler for free.
- [ ] No raw tool name, JSON or lot id appears on the cooler surface; lots are chosen by variety, grade and nights held.
- [ ] Temperature, humidity, capacity and decay are bounded, unit-labelled and defaulted to the last good setpoints, and a setpoint outside the safe band is explained before saving.
- [ ] The store step shows remaining capacity, current setpoints and the forecast beside the choice, and every store, repair and sale ends in a receipt.
- [ ] A cooler with no temperature reading shows `no reading` with the last known value, not a cold default; a test names that behaviour.
- [ ] At 360 px the cooler card and sale dialog have no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.

## Core dependencies (out of scope)

- The decay curve, grade discounts, bunch-capacity enforcement, energy formula and the exact enabling-tool gate are engine-owned. This prompt asks that they exist and be surfaced honestly.
- Whether a cooled lot is a separate storage entity or a field on the lot is an engine data-model decision.
- Florist demand and market price curves belong to the sales and marketing features.
