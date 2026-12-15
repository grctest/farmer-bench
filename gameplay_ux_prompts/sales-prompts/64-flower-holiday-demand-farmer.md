# Holiday flower demand - gameplay UX prompt

> Adapted from `prompts/sales-prompts/64-flower-holiday-demand-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Read the season like a florist: see the holiday demand spikes coming, time your cuts so the flowers are at their best, sell into the peak price within your daily capacity, and don't get stuck holding wilting stock after the party.

## Goals

- Make price discovery a skill: a readable price chart with holiday markers, a forecast band and the actual evening close.
- Make timing matter: cut and bunch decisions lead or lag the peak, and the player can see the window.
- Make capacity a real ceiling: a daily bunch meter caps how much of a spike can be captured.
- Make perishability a fair consequence: unsold holiday stock visibly wilts and is written down, not silently kept at full value.
- Keep the market honest: a player-entered price is ignored, and the engine quote is the one that settles.

## Where it appears

- **Guided Farm:** a "Flower Market" card with a mini price sparkline and holiday badges, a Season Planner screen, and suggestion cards ("Mother's Day is 9 days out - start cutting").
- **Manual:** More Tools > Markets > Price chart and direct sale, plus Holdings for held lots.
- **AI cockpit:** a market-timing job view showing the price path the model read, its cut and sale calls, and the realized outcome.

## Core loop

1. **Notice** the holiday markers and the current flower price on the market card.
2. **Plan** a cut so stems are ready inside the window.
3. **Cut and bunch** with a work order.
4. **Sell** into the strongest close, bounded by daily capacity.
5. **Deal with leftovers**: cool them, discount them or watch them spoil.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View price path | Market card > "Flower prices" | Crop, window | Shows past closes, a forecast band and holiday markers |
| Plan a cut | Season Planner | Field, target day | Queues a cut work order timed for the window |
| Sell bunches | Market board > buyer > "Sell" | Lot, quantity (bounded by capacity) | Posts the engine quote, debits the lot |
| Hold in cooler | Bunch lot > "Store" | Cooler slot | Slows vase-life loss |
| Discount or dispose | Bunch lot > "Clear" | Lot | Sells at the cull or clearance price, or disposes |
| Pick sale quantity | Sale dialog > Quantity | Whole bunches, 1 to min(lot, capacity left), default capacity left | Shows the quote for that quantity and any bunches that will queue |
| Set target day | Season Planner > Target day | Day picker inside the holiday window, default the recommended cut day | Shows whether the cut lands before the peak |
| Choose window | Price chart > Window | Select of 7, 30 or 90 days, default 30 | Redraws closes, band and holiday markers |

## Screens and panels

- **Holiday calendar:** a year strip with holiday badges, expected demand strength and the recommended cutting lead time.
- **Price chart:** evening closes, a shaded forecast band, a vertical "today" line and holiday markers; hover or focus shows exact values.
- **Capacity strip:** bunches sold today versus the daily limit for each buyer.
- **Held stock panel:** each lot with vase-life days, condition and the projected value if sold today versus after the holiday.
- **Sales planner:** expected bunches by day, capacity remaining and a gap warning.
- **Empty state:** "No flower lots yet. Plant cut flowers to catch the next holiday window."

## Feedback and consequences

- **Before commitment:** expected price band, capacity left and the freshness of the lot at sale day.
- **After commitment:** journal line ("Sold 210 bunches into the peak at $104.20 - capacity 210/240"), the realized price versus forecast, and the updated stock.
- **Warnings:** "Holiday peak is 3 days away - your flowers need 5 more days", "Capacity nearly full - extra bunches will wait", "This lot has 2 vase days left".
- **Never hide:** the forecast is a band, not a promise; unsold stock loses value; the daily cap.
- **In-dialog receipt:** the sale keeps the result in the dialog - the settled quote, capacity used ("210 of 240"), realized price versus the forecast band, and the vase days left on the remainder - with "Sell another" and "Done".
- **The deal before commitment:** the sale Review shows unit, quantity, per-bunch quote, capacity left and the lot's freshness on the sale day, with the forecast labelled a band "(estimate)" and the evening close the only settled number.

## Progression and unlocks

- **New player:** one holiday and one buyer; the tutorial is "Sell flowers during a holiday week".
- **Mid game:** more buyers, cooler storage and a second annual holiday unlock.
- **Later:** subscription price feeds sharpen the forecast band, and contract buyers offer pre-holiday bookings.

## Failure and recovery

- "The forecast was high but the close came in low. That happens - the band shows the uncertainty next time." -> a "View forecast accuracy" link.
- "Holiday capacity is full. Your bunches will wait until tomorrow - and lose a vase day." -> button "Hold in cooler".
- "Unsold holiday stock spoiled and was written down by $180.00." -> the loss is itemized in the journal.
- Failed sales leave the lot and cash unchanged.

## Workers and automation

- Holiday cut and bunching spikes can be covered by extra crew or overtime; the crew panel shows the cost.
- The cooler automation slows decay; it does not decide sales.
- AI mode: the cockpit compares the model's timing against the realized peak and labels early, on-time or late.

## Accessibility and comfort

- Keyboard path from Market card -> chart -> planner -> sale dialog.
- The chart has a text summary ("price rose from 78 to 104 over 6 days around the holiday") and a table view.
- Forecast bands use pattern plus label, not color alone.
- Vase-life countdowns are announced in words.
- Reduced motion disables the chart draw animation and confetti at peak sales.
- At 360 px the chart falls back to its table view and the planner stacks field, target day and capacity in one column; no horizontal overflow, and chart cursor, holiday badges and the quantity stepper keep 44 px targets.
- Axe is clean of serious/critical findings on the market card and sale dialog, and the chart's accessible name matches its visible summary ("Price rose from 78 to 104 around the holiday").

## Player mental model and learnability

- **Prerequisites:** the student knows flowers have a vase life and that a market price changes by day.
- **Likely misconception:** the forecast is the price. It is a band around an uncertain close, so the chart must separate the band from actual closes and the receipt must compare realized with forecast.
- **First success:** plan a cut for one holiday, sell bunches into the peak within daily capacity, and see the realized price versus the band.
- **Teaching order:** read the holiday calendar, plan a cut, watch the price path, sell into capacity, then handle leftovers.
- **Safe practice:** the first holiday has one buyer, a generous capacity and a tutorial sale.

## Usability risks

- **Cutting too late or too early for the peak** - prevention: the holiday calendar shows the recommended cutting lead time and the planner warns "your flowers need 5 more days"; recovery: the planner re-times the cut work order.
- **Hitting the daily capacity ceiling** - prevention: the capacity strip shows sold versus limit per buyer; recovery: "Hold in cooler" or another buyer keeps the bunches from wilting.
- **Holding wilting holiday stock too long** - prevention: the held-stock panel compares value today versus after the holiday; recovery: "Clear" discounts or disposes with the loss itemized.
- **Trusting a forecast as a promise** - prevention: the band is labeled with pattern and uncertainty text; recovery: "View forecast accuracy" after a miss.
- **A held lot's "value after the holiday" read as money in hand** - prevention: the projection is tagged "(estimate)" and sits beside the today value, not instead of it; recovery: the eventual write-down line shows the real number and the held-stock panel reconciles it.
- **A full capacity silently dropping the sale quantity** - prevention: the quantity field caps at capacity left and says "240 max today - 30 will queue"; recovery: "Hold in cooler" keeps the queued bunches from losing a vase day.

## Emotional experience and pacing

- **Before:** anticipation - the holiday is coming and the calendar is glowing.
- **During:** timing tension - cut, bunch, sell before capacity and wilting close in.
- **After:** a festive high on a peak sale; a fair, itemized loss on spoiled stock.
- **Peak and ending:** the peak sale at the holiday close is the peak; the leftover decision is the ending. Remove any feeling that a low close was cheating.

## Juice and feedback moments

- **Holiday marker** (level 1): the badge appears on the price chart and calendar with its lead time; reduced motion: same; sound: none.
- **Peak sale** (level 3): the price line hits the close and the receipt counts up, with confetti only at a genuine peak; reduced motion: final receipt without confetti; sound: festive bell, opt-in.
- **Capacity full** (level 1): the capacity strip fills and the next bunches queue with a vase-day warning; reduced motion: static strip; sound: none.
- **Spoiled write-down** (level 2): the loss line posts in amber with the amount and days held; reduced motion: static line; sound: none.

## Open questions

- How many holidays per year make timing a skill without making the calendar noisy?
- Should the forecast band visibly widen as the holiday approaches?
- Is confetti at a peak sale worth it, or does it read as marketing?

## Acceptance criteria

- [ ] A student can see a holiday window, plan a cut and sell into it without reading JSON or a tool name.
- [ ] The price chart marks holidays and shows the forecast band separately from actual closes.
- [ ] Daily capacity is visible and enforced, with a clear message when it is reached.
- [ ] Unsold perishable stock shows a warning and is written down rather than kept at full value.
- [ ] A player-entered price has no effect, and the UI says so.
- [ ] The realized sale appears in the journal/inbox with price versus forecast.
- [ ] A failed sale or spoiled lot is explained and visible.
- [ ] Workers needed for a holiday spike are shown with their cost.
- [ ] No raw tool name, JSON or market id appears on the chart or sale dialog; the unit is always "bunches".
- [ ] Every number is bounded and unit-labelled: quantity is capped by the lot and the daily capacity, the quote carries $/bunch, and the band is tagged "(estimate)".
- [ ] Current state sits beside the choice: capacity sold versus limit and the lot's vase days are visible in the sale dialog.
- [ ] The sale ends in an in-dialog receipt that sets the realized price next to the forecast band.
- [ ] A 360 px render of the market card and sale dialog has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- The seeded price path, mean reversion, holiday seasonal factors and the flower price profile are engine/catalog calibration; the UI displays them.
- Daily capacity values and storage decay rates are engine truth.
- The shelf-life spoilage share and write-down rules are engine rules.
- Market report notice cadence is a market-system setting.
