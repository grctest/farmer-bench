# Value-added goods - gameplay UX prompt

> Adapted from `prompts/sales-prompts/41-value-added-goods-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Turn raw milk, meat and produce into cheese, butter, canned and cured goods, and sell a finished product at a proud price - if you make it, store it and sell it before it spoils.

## Goals

- Make the processing chain legible: raw lot in, line and recipe, yield, finished lot out.
- Show the finished-good price before the player commits, and the shelf-life clock after.
- Make spoilage a real, fair consequence: an expired lot is rejected, not silently discounted or sold.
- Let the player compare selling raw versus processing, including time, labour and spoilage risk.
- Teach batch planning: don't make more than you can sell.

## Where it appears

- **Guided Farm:** a "Creamery / Cannery" building card once a processing line is owned; a finished-goods shelf card; suggestion cards ("Your cheddar is ready to sell", "Butter expires in 3 days"); inbox sale results.
- **Manual:** Buildings > Processing line, and Inventory > Finished goods.
- **AI cockpit:** a processing view showing the model's batch, recipe, shelf-life and sale calls.

## Core loop

1. **Notice** a finished-good opportunity: a raw lot, a free line and a buyer.
2. **Choose** a recipe and batch size, with a yield and price preview.
3. **Confirm** the run: raw lot is consumed, time and labour are booked.
4. **See** the finished lot appear on the shelf with a freshness bar and a price.
5. **Sell** in date, or watch the shelf-life countdown and act before it expires.
6. **Learn** - if it spoiled, the lot shows why and what to change next batch.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Start a batch | Processing line | Recipe, raw lot, batch size | Consumes raw lot, starts the run with a finish time |
| View recipe card | Processing line | Recipe | Yield, inputs, time, labour, expected price and shelf life |
| Collect finished goods | Processing line | - | Moves the finished lot to the shelf with a made-on date |
| Check shelf life | Finished goods shelf | Lot | Days remaining, storage condition, value at risk |
| Sell finished lot | Finished goods shelf or Market | Lot, quantity, buyer | Posts the published price to cash |
| Discard or compost | Finished goods shelf | Lot | Removes the expired lot and posts any disposal cost |
| Improve storage | Shelf > Storage | Cold room / cellar upgrade | Extends shelf life at a capital cost |

## Screens and panels

- **Processing line:** line header (capacity, condition, power), recipe cards with input icons, yield, time and price, and a batch queue.
- **Batch dialog:** raw lot picker (only eligible lots), batch size slider with yield preview, cost breakdown (raw value, labour, energy, packaging) and expected revenue; a "sell raw instead" comparison.
- **Finished-goods shelf:** lot cards with product art, quantity, made-on date, freshness bar, current value and a sell/discard action; sort by "expires soonest".
- **Spoilage state:** an expired card is visibly different (greyed, "EXPIRED - cannot be sold"), with the disposal action and a "what caused this?" note.
- **Market listings:** published finished-good prices by buyer, with demand notes and volume limits.
- **Empty state:** "No processing line yet. Build a creamery or cannery to turn raw goods into finished products."

## Feedback and consequences

- **Before commitment:** the batch preview shows expected yield, cost, gross revenue, shelf life and the "sell raw" alternative; the recipe card shows the price band.
- **After commitment:** journal lines ("Made 240 kg of cheddar from 2,400 L of milk; sale value $X"), shelf updates and cash on sale.
- **Warnings:** "This batch will finish after the fair buyer closes", "Shelf life is 21 days - you have 18 days of demand", "Expires tomorrow".
- **Never hide:** shelf life, the spoilage risk of a large batch, or the fact that an expired lot is worth nothing.

## Progression and unlocks

- **New player:** a single simple recipe (butter) on a small line; the first batch is guided with a preview and a sale.
- **Mid game:** cheese, canned and cured goods; the player can choose batch sizes and compare raw versus processed.
- **Later:** multiple lines, cold storage upgrades, seasonal demand and buyers that prefer aged or premium goods.
- **AI cockpit:** the processing view unlocks after the player uses AI mode on a sale.

## Failure and recovery

- "This lot has expired and cannot be sold. Discard it or compost it." -> buttons "Discard" and "Compost".
- "There is no buyer for this good today." -> "Store it (shelf life X days) or try another buyer".
- "The line is busy until day 214." -> "Queue the batch or use another line".
- "You do not have enough raw goods for this batch." -> "Order more milk or reduce the batch size".
- An expired lot keeps a permanent card in the shelf history with the cause, and the next batch preview warns when the same mistake is about to repeat.

## Workers and automation

- Batch work appears as a work order (make butter, pack cheese) that can be assigned to crew; the crew panel shows hours and who is free.
- Line automation, when owned, is listed with condition and last run; the manual start-batch action is never hidden.
- AI mode: the cockpit shows the batch the model chose, the shelf-life reasoning and the sale it made.

## Accessibility and comfort

- Keyboard path from the building card to the line, recipe, batch dialog and shelf.
- Freshness is shown with a text label ("fresh", "use soon", "expires tomorrow", "expired") plus a bar; never color alone.
- Quantities always carry units (kg, L, loaves) and prices carry per-unit and total.
- The shelf can be sorted and filtered by expiry with a text summary ("3 lots expire this week, $420 at risk").
- Reduced motion turns off the product pop-in animation.

## Player mental model and learnability

- **Prerequisites:** the student has raw goods (milk, meat, produce), storage and a market.
- **Likely misconception:** processing always pays more. It adds time, labour and spoilage risk, and an expired lot is worth nothing.
- **First success:** make one butter batch, collect it to the shelf, and sell it in date with the price matching the shelf.
- **Teaching order:** one recipe, the batch preview, the shelf and freshness, selling in date, expiry and disposal, raw-versus-processed comparison.
- **Safe practice:** a guided first batch with a small line and a preview; a batch can be sized down; the "sell raw instead" comparison sits beside every batch.

## Usability risks

- **Making a batch bigger than demand** - prevention: the preview warns "Shelf life is 21 days - you have 18 days of demand"; recovery: shrink the batch size before confirming.
- **Trying to sell an expired lot** - prevention: the card is greyed with "EXPIRED - cannot be sold"; recovery: Discard or Compost, with a "what caused this?" note.
- **Forgetting a lot on the shelf** - prevention: sort by "expires soonest" and an inbox warning "Butter expires in 3 days"; recovery: sell at the published price or improve storage.
- **Expecting the shelf price to differ from the sale ticket** - prevention: the shelf price is the published price; recovery: the ticket reconciles, and a mismatch blocks the sale.

## Emotional experience and pacing

- **Before:** craft pride in turning raw goods into something finished.
- **During:** planning tension - batch size versus time to sell.
- **After:** satisfaction on an in-date sale; a fair lesson when something spoils.
- **Peak and ending:** the finished lot appearing on the shelf is the peak; the sale ticket is the ending. Remove waste without teaching: a spoiled lot always explains why.

## Juice and feedback moments

- **Batch completes** (level 2): the finished lot pops onto the shelf with its freshness bar; reduced motion: instant card; sound: none.
- **Sale posted** (level 3): the shelf card clears and cash posts with the published price; reduced motion: static receipt; sound: a canning pop, opt-in.
- **Expiry warning** (level 1): the freshness bar turns amber with a text label; reduced motion: label only; sound: none.
- **Spoiled lot** (level 2): the card greys with the cause note, never a cash mint; reduced motion: static state; sound: none.

## Open questions

- Do students plan batch size to demand, or do they overshoot once before learning?
- Is the shelf or the market the better place to teach pricing?
- Does a spoiled lot teach more when kept in history than when removed?

## Acceptance criteria

- [ ] A student can run a batch from raw lot to finished lot to sale without reading JSON or a tool name.
- [ ] The recipe card shows yield, cost, expected price and shelf life before a batch starts.
- [ ] The finished lot shows a live freshness state and the days remaining.
- [ ] Selling an in-date lot posts the published price; an expired lot is rejected with an explanation and a disposal action.
- [ ] The player can compare "sell raw" versus "process and sell" before committing.
- [ ] Batch size trade-offs (more product versus spoilage risk) are visible in the preview.
- [ ] The sale ticket reconciles to the price shown on the shelf.
- [ ] A spoiled lot is kept visible in history and never mints cash.

## Core dependencies (out of scope)

- Exact processing yields, line costs, finished-good prices and shelf-life bands are catalog and engine values; the UI displays them.
- Cold-chain and storage-temperature modelling are engine rules; the UI only shows the resulting shelf life.
- Buyer demand curves and finished-good market depth come from the market engine.
- Recipe unlocks and line upgrades depend on the building/catalog system.
