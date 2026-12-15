# Weather livestock sale logistics farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/29-weather-livestock-sale-logistics-farmer.md`. Focus: the Guided Farm experience of selling animals around the weather - processor pickups, missed trucks, and the discounts that follow.

## Player fantasy

The truck is booked, the animals are ready, and the forecast says mud or heat. You want to feel like a market-smart producer: know the pickup risk days ahead, choose to ship early or reschedule, and read the ticket afterwards so every discount is a line you understand rather than a mystery deduction.

## Goals

- **See pickup risk ahead**: the weather forecast, sale-ready animals, the pickup schedule and channel terms on one card, with the risky day marked.
- **Understand the outcome**: a pickup under rain or heat is shown as at risk, delayed or missed, with the reason in plain words.
- **Reschedule with intent**: a missed or risky pickup can be rescheduled, with the cost and the new discount window previewed.
- **Read the discounts**: weight and quality discounts driven by heat or delay are itemized with their cause on the ticket.
- **Settle the sale honestly**: the sale mutates real inventory and posts real revenue, and the receipt matches the preview.
- **Learn the market**: the season recap shows what weather-timed sales earned versus what a missed pickup cost.

## Where it appears

- **Guided Farm:** the Market desk pickup card, the Sale wizard and its ticket, the Weather strip, Pickup event cards, and the season recap.
- **Manual:** the livestock sale and pickup forms with species, channel and lot pickers - brief.
- **AI cockpit:** the sale view with pickup risk, discounts and the sale calls made, with rejected calls and their reason - brief.

## Core loop

1. **Notice** the pickup schedule and the weather risk on the market card.
2. **Choose** to confirm the pickup, ship early, reschedule or hold.
3. **Confirm** after a preview of the net price, every discount and the new date if rescheduled.
4. **See** the settled sale: inventory gone, cash in, receipt in the journal.
5. **Plan** the next sale from the recap and the terms board.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read pickup risk | Market card | - | Weather band per pickup day and the risk label |
| Confirm the sale | Sale wizard > Review | Species, weight, channel, quantity | Net price previewed with discounts, then settled |
| Ship early | Pickup card > Ship early | Lot, date | New pickup date and any early fee shown |
| Reschedule | Pickup card > Reschedule | Lot, new date | New date, expected discounts and holding cost |
| Read the ticket | Sale wizard > Ticket | - | Weight, quality, delay discount rows with causes |
| Review the season | Season recap > Sales | - | Weather-timed sales versus missed pickups |

- The sale wizard takes species, lot, channel and quantity as pickers with each lot's weight in kg; reschedule takes a date picker that marks each candidate day's weather risk, and ship-early shows the early fee before it is accepted.
- Review opens with every discount row expanded - the net cannot be confirmed while a discount is collapsed or unread.

## Screens and panels

- **Market desk card:** next pickup day, weather band for that day, sale-ready animals by species and weight, and channel terms in short form.
- **Pickup risk strip:** each of the next seven days with a weather band and a risk word - clear, at risk, likely miss - each labeled as a forecast with its uncertainty.
- **Sale wizard:** lot selection, channel choice, the net preview, and the confirm step.
- **Ticket:** gross weight, price per kg or per head, and each discount row with its cause ("heat shrink", "rain delay", "quality") and its amount.
- **Reschedule dialog:** old date, new date, holding cost, expected discount change, and the risk on the new date.
- **Empty state:** "No animals are sale-ready. The pickup card appears when a lot is ready."

## Feedback and consequences

- **Before commitment**: the net price with every discount, the weather risk on the pickup day, and the cost of rescheduling.
- **After commitment**: journal lines naming the lot, the channel, the net and each discount; inventory and cash deltas; the receipt keeps the same rows.
- **Warnings**: a pickup day at risk, a sale with a heavy discount, a reschedule that lands on a worse day, and a lot passing its ideal weight window.
- **Never hide**: the discount causes, the fact that a pickup risk is a forecast, or a missed pickup that delayed payment.
- **Receipt:** the settled ticket keeps the preview's rows - gross weight, price, each discount with cause, net - and stays until dismissed; a reschedule receipt shows the old and new dates, the holding cost and the risk on each.
- **The deal before commitment:** Review shows net, every discount and the pickup day's weather band in one block, and the confirm button names the net it will post.

## Progression and unlocks

- **New player:** one lot, one channel, a clear week and a simple sale.
- **Mid game:** a risky pickup day, the first reschedule, and the discount breakdown.
- **Later:** several channels with different weather sensitivities and a recap comparing timing.

## Failure and recovery

- "The pickup was missed: the road was impassable after 40 mm of rain. The next slot is in 3 days." -> reschedule is one click, with the holding cost shown.
- "This lot is not sale-ready: the animals are below the minimum weight." -> the card shows the weight and the target.
- "This channel does not accept the species." -> the channel list is filtered to what accepts it.
- Every refusal stays in the journal with its reason and the next valid action.

## Workers and automation

- Hauling and loading are work orders with a crew, a vehicle and a phase; the market card shows whether the load is scheduled, in transit or settled.
- If a crew is short, the pickup card says what will be missed and offers to reschedule before the truck arrives.

## Accessibility and comfort

- Keyboard path: market card -> sale wizard -> ticket -> confirm; focus returns to the card.
- Risk and discount status carry words and icons ("at risk", "heat shrink"), not only red.
- Weight in kg, price per kg, and net in currency with tabular figures; forecasts are visibly estimates.
- Reduced motion: risk strips and counts snap to final values; dust and rain are decorative and can be off.
- Plain words: "pickup", "channel", "shrink" and "delay discount" are explained once.
- At 360 px the pickup strip and ticket rows wrap or scroll vertically with no horizontal overflow; Confirm, Reschedule and Ship early are 44 px targets.
- Axe clean on the Market desk with the sale wizard open; the risk words ("at risk", "likely miss") match their visible text and are not carried by colour alone.

## Player mental model and learnability

- **Prerequisites:** animals are sold by weight and quality, a truck must come, and weather can stop it.
- **Likely misconception:** that the posted price is what gets paid - students will miss that weather, delay and quality change the net. The ticket with cause-labeled rows is the main teaching surface.
- **First success:** timing a sale before a rain day and seeing the net hold with no delay discount.
- **Teaching order:** pickup schedule -> weather risk -> net preview -> discounts -> reschedule, by doing through one sale.
- **Safe practice:** Practice mode; the sale is previewed with its net and can be cancelled before settling, and a reschedule is reversible until the new date.

## Usability risks

- **A sale is confirmed without the discount visible** - prevention: the net preview with every row appears before confirm; recovery: the receipt keeps the rows.
- **A reschedule lands on a worse day** - prevention: both dates' risk shown side by side; recovery: a second reschedule is one click.
- **A pickup risk is read as certainty** - prevention: the risk word carries a forecast label and a band; recovery: the seven-day strip shows alternatives.
- **The herd-status projection disagrees with the observation** - prevention: one source per number with a label; recovery: the discrepancy is explained in the detail.
- **A channel is disabled with no reason** - prevention: an unavailable channel says "does not accept this species" or "no pickup this week" on the row; recovery: the list is filtered and the reason stays visible.
- **The preview net is read as the settled price** - prevention: values are labelled estimates until the ticket settles; recovery: the ticket reconciles row by row and any difference is explained.

## Emotional experience and pacing

- **Before:** anticipation - a lot is ready and the market is open.
- **During:** focused judgement while comparing the net, the weather and the date.
- **After:** satisfaction when the ticket matches the preview; sober acceptance when weather took a bite.
- **Peak and ending:** the peak is the first sale fully understood; the ending is the season total. Remove suspicion: no unexplained deduction on any ticket.

## Juice and feedback moments

- **Pickup risk strip updates** (level 1): the day's risk word changes with a forecast label; reduced motion: text changes in place; sound: none.
- **Ticket settles** (level 2): the net value counts to its final figure and each discount row settles in order; reduced motion: final numbers; sound: a soft coin, opt-in.
- **Truck arrives** (level 2): the pickup card flips from scheduled to in transit with the crew named; reduced motion: static badge; sound: a distant engine, opt-in.
- **Season settles** (level 3): the recap totals timed versus missed pickups, once; reduced motion: static recap; sound: a short warm chime, opt-in.

## Open questions

- Should the player see a price range for each pickup day, or only the risk words?
- How many discounts can a beginner read before the ticket becomes noise?
- Should a missed pickup be an event with a story or a pure outcome?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The pickup card shows the weather risk for each pickup day as a labeled forecast.
- [ ] The sale preview shows the net and every discount with its cause before confirm.
- [ ] A missed pickup explains its cause and offers a reschedule with cost.
- [ ] The receipt matches the preview row for row.
- [ ] Species, lot, channel, quantity and reschedule date are pickers; no lot or channel id is typed or shown as a label.
- [ ] Review shows net, every discount with its cause and the pickup-day weather risk before confirm, and the ticket repeats the rows.
- [ ] A reschedule previews the holding cost and both dates' risk side by side.
- [ ] The Market desk and sale wizard at 360 px have no horizontal overflow, and confirm and reschedule are 44 px targets.
- [ ] Axe reports no serious or critical violations with the sale wizard open.

## Core dependencies (out of scope)

- The pickup outcome rules, weather sensitivity, weight and quality discounts, and sale settlement are engine behavior; the UI displays them.
- Inventory mutation and revenue settlement are engine authority; the UI shows the result.
- Weather generation decides rain and heat; the UI attributes pickup risk to it.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
