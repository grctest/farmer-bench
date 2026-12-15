# Heat milk cold chain farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/26-heat-milk-cold-chain-farmer.md`. Focus: the Guided Farm experience of a hot day at the dairy - watching the bulk tank warm, choosing a dump or a cooling move, and understanding what each costs.

## Player fantasy

It is a 35-degree afternoon and the bulk tank is climbing. You want to feel the pressure of a cold chain as a dairy hand does: see the temperature rising hour by hour, know which milk is still saleable, cool it in time or dump it honestly, and at the end of the month understand exactly what the heat cost you.

## Goals

- **See cold-chain risk early**: ambient heat, tank temperature and cooling capacity on one card, with the trend rather than a single reading.
- **Watch the warming honestly**: the day's rise is attributed to ambient heat and to cooling, so the player learns what is driving it.
- **Dump or save deliberately**: a dump is a real loss with a reason and a receipt, never a silent disappearance.
- **Understand quality**: warmed milk and dumped milk are scored in plain terms, and the quality discount shows in the sale.
- **Cool on purpose**: a cooling action shows what it will do to the tank before it is run, and it changes the tank state.
- **Learn the summer**: the season recap totals the milk lost, the discounts paid and the cooling spent.

## Where it appears

- **Guided Farm:** the Animals desk dairy card, the tank panel, the Weather strip, Dump notices in the journal, the Milk sale ticket, and the season recap.
- **Manual:** the dairy tank and cooling forms with herd and tank pickers - brief.
- **AI cockpit:** the tank view with temperature, cooling status and the dump decisions taken, calls made and rejected with reason - brief.

## Core loop

1. **Notice** the tank temperature, its trend and the forecast heat on the dairy card.
2. **Choose** to cool, to shift collection earlier, to dump, or to hold.
3. **Confirm** after a preview of the temperature effect, power cost or milk loss.
4. **See** the settled tank state and the milk value after the choice.
5. **Plan** tomorrow's milking and collection from the journal and the recap.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the tank | Dairy card | - | Tank temperature, trend, cooling capacity and milk volume |
| Run cooling | Tank panel > Cool | Tank, cooling setting | Temperature effect and power cost previewed, then applied |
| Move collection | Tank panel > Collection | Tank, pickup slot | Earlier pickup shown against the heat curve |
| Dump milk | Tank panel > Dump | Tank, volume, reason | Volume removed from saleable stock with a receipt |
| Read quality | Milk sale ticket | - | Quality band, discount lines and the reason for each |
| Review the season | Season recap > Dairy | - | Milk lost, discounts paid and cooling cost |

- Cooling takes a tank picker labelled by herd and volume (never a tank id), a cooling-setting select, and a duration bounded in hours with the power cost in kWh shown; the dump dialog takes a volume bounded by the saleable litres, defaults to the at-risk litres and requires a reason.
- Collection timing is a pickup-slot picker with each slot's heat band, not a typed time; the tank picker lists only tanks that hold milk.

## Screens and panels

- **Dairy card:** tank temperature with an hour-by-hour sparkline, the safe band marked, ambient heat in °C, and cooling on/off with capacity.
- **Tank panel:** volume in L, temperature, hours in the danger zone, and the next decision point.
- **Dump dialog:** volume, why it is being dumped (too warm, failed cooling, forced by the engine), the lost value and the receipt line it will create.
- **Milk sale ticket:** litres, quality band, base price, discount rows with reasons, and net.
- **Cooling row:** the setting, the expected temperature drop, power draw and duration - each labeled as an engine figure or an estimate.
- **Empty state:** "The tank is empty. Milk appears here after the morning milking."

## Feedback and consequences

- **Before commitment**: the tank's current temperature, the expected temperature after cooling or dumping, the power or milk cost, and the quality effect.
- **After commitment**: journal lines naming the tank, the volume, the reason and the settled value; the ticket keeps the same rows.
- **Warnings**: tank above the safe band, cooling failing, a collection that will arrive after the heat peak, and a dump that is about to be forced.
- **Never hide**: the dump volume, the quality discount, or a cooling failure. If a cooler has failed and no action can end it, the card says so plainly rather than showing a cooling toggle that does nothing.
- **Receipt:** a cooling run ends on a receipt with the tank temperature before → after, the kWh spent and the hours in the danger zone; a dump receipt keeps the volume, the reason and the lost value on screen until dismissed.
- **The deal before commitment:** the dump dialog shows the litres, the value lost and the quality that goes with them before confirm, and the cooling preview shows the expected temperature drop against the safe band, labelled an estimate.

## Progression and unlocks

- **New player:** one tank, one herd, the dairy card and a warm afternoon.
- **Mid game:** cooling settings, collection timing and the first dump decision.
- **Later:** a heat wave with a failing cooler, multi-tank dairies, and the recap comparing summer strategies.

## Failure and recovery

- "The tank is above the safe band. Milk will be dumped at the evening check unless it is cooled." -> the cool action and the dump preview are both on the card.
- "Cooling is running but the tank is still warming: the cooler is under capacity for this heat." -> offers a second unit or an earlier collection.
- "This milk was dumped: it sat 4 hours above the safe band." -> the receipt links to the tank history.
- Every refusal stays in the journal with its reason and the next valid action.

## Workers and automation

- Milking, tank checks and collection are work orders with a crew and a phase; the dairy card shows who is on the tank and whether the evening check is covered.
- Cooling can be set to run automatically; the card shows the setting and the power it is costing, and the crew panel shows who responds if it fails.

## Accessibility and comfort

- Keyboard path: dairy card -> tank panel -> cool or dump dialog -> confirm; focus returns to the tank card.
- Temperature status is shown with text and an icon ("above safe band"), not only red.
- °C, L, kWh and currency with tabular figures; estimates are marked.
- Reduced motion: the sparkline and temperature values snap to their latest reading; steam and shimmer are decorative and can be off.
- Plain words: "safe band", "quality discount" and "dump" are explained once.
- At 360 px the tank panel and the dump dialog fit one column with no horizontal overflow; Cool, Dump and Collection are 44 px targets.
- Axe clean on the dairy card with the dump dialog open; the "Dump milk" name includes the volume it will dump and matches the visible label.

## Player mental model and learnability

- **Prerequisites:** milk spoils when warm, cooling costs power, and a colder tank protects value.
- **Likely misconception:** that the tank is either cold or broken - students will miss that ambient heat steadily warms it and that a full tank warms faster. The sparkline and the hours-in-danger reading are there to show the slide.
- **First success:** cooling the tank before collection and seeing the quality band hold on the ticket.
- **Teaching order:** tank reading -> ambient heat -> cooling -> collection timing -> dump -> quality discount, by doing through one warm afternoon.
- **Safe practice:** Practice mode with a small tank; a dump is previewed and can be cancelled before it settles.

## Usability risks

- **A dump happens with no explanation** - prevention: the dump dialog names the reason and the volume before it settles, and every forced dump is announced first; recovery: the receipt and tank history show what led to it.
- **The quality discount is discovered after the sale** - prevention: the discount rows appear on the preview ticket; recovery: the receipt keeps the same rows.
- **A cooling action looks like it worked when it did not** - prevention: the tank trend is shown after the action and a failure is stated; recovery: the card offers service or a second unit.
- **The tank figure disagrees between screens** - prevention: one published tank figure with a source label; recovery: the detail explains any difference from a herd-level estimate.
- **Dump is unavailable during a forced dump with no visible reason** - prevention: the control reads "Dumped at the evening check - 4 h above the safe band" and links to the history; recovery: the receipt and tank history show the timeline.
- **A predicted tank temperature is read as measured** - prevention: the projection is labelled "estimate" with its horizon; recovery: the settled reading replaces it and the difference is shown.

## Emotional experience and pacing

- **Before:** vigilance - a hot day and a full tank.
- **During:** focused pressure as the temperature climbs and the choice narrows.
- **After:** relief when the milk is saved, and a clean, unsentimental accounting when it is dumped.
- **Peak and ending:** the peak is the save - cooling just in time before collection; the ending is the monthly recap. Remove shame from an honest dump: it should read as a cost, not a failure of character.

## Juice and feedback moments

- **Tank temperature falls** (level 2): the gauge descends to the settled value and the safe-band marker holds; reduced motion: final value; sound: a soft cooling hum, opt-in.
- **Collection saves the milk** (level 2): the ticket posts with the quality band intact and the litres leave the tank; reduced motion: static ticket; sound: a light chime, opt-in.
- **Dump settles** (level 2): the volume leaves the tank with a quiet receipt line, no celebration; reduced motion: static receipt; sound: none.
- **Heat wave ends** (level 3): the recap counts the litres saved and lost, once; reduced motion: static recap; sound: a short warm tone, opt-in.

## Open questions

- Should the player see a predicted tank temperature for the next hours, and with what uncertainty?
- Is the dump decision better placed on the tank or on the milk sale screen?
- How much of the quality scoring should be explained before the first sale?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The dairy card shows tank temperature, its trend and ambient heat before the tank passes the safe band.
- [ ] A cooling action previews its temperature effect and power cost and visibly changes the tank state.
- [ ] Every dump names its reason and volume and leaves a receipt.
- [ ] The quality discount appears on the preview ticket before the sale is confirmed.
- [ ] A cooling failure is stated plainly when no action can end it.
- [ ] Tank, cooling setting and pickup slot are pickers; no tank id or raw time is typed.
- [ ] Dump volume is bounded by the saleable litres, defaults to the at-risk volume and requires a reason; the receipt keeps volume, reason and lost value.
- [ ] The cooling preview shows the temperature effect and kWh cost as estimates, and the receipt shows the settled temperature.
- [ ] At 360 px the dairy card and dump dialog have no horizontal overflow and the actions are 44 px targets.
- [ ] Axe reports no serious or critical violations with the dump dialog open.

## Core dependencies (out of scope)

- The dairy tank tick, ambient-heat wiring, dump rules, quality scoring and milk settlement are engine behavior; the UI displays them.
- The nightly herd pass owns tank temperature and milk movement; the UI previews and reports.
- Weather generation decides the hot days; the UI attributes them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
