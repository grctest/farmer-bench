# Bouquets and wreaths (value-added flowers) - gameplay UX prompt

> Adapted from `prompts/sales-prompts/61-flower-bouquet-value-added-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Turn a field of stems into a gift shop: design bouquets and wreaths at the finishing bench, keep their quality and shelf life in view, and sell finished pieces for far more than raw flowers - as long as you don't let them wilt on the shelf.

## Goals

- Make the value jump visible: raw stems in, finished bouquets out, with the added cost, labour and price shown side by side.
- Preserve quality honestly: a bouquet made from cull stems must never sell as a premium piece.
- Make shelf life a real clock: a countdown on every finished lot, a warning before expiry and a hard block after it.
- Teach the finishing decision: which flowers, how many, which recipe, and whether the market wants bouquets or wreaths this week.
- Keep every sale single-posted and impossible for the player to re-price.

## Where it appears

- **Guided Farm:** a "Flower Workshop" card on the farmstead map, a Finishing Bench screen and suggestion cards ("Your A-grade stems would make premium bouquets").
- **Manual:** More Tools > Processing with the finishing-line form, plus Markets for the finished-good sale and Holdings for raw and finished lots.
- **AI cockpit:** a production job view showing the batch the model started, its inputs and outputs, shelf-life state and settlement.

## Core loop

1. **Notice** the Workshop card: raw stems by grade, finished stock, soonest expiry and today's finished-good price.
2. **Choose** a recipe (bouquet or wreath), the stems to use and how many batches to run.
3. **Confirm** with a preview of inputs consumed, labour, expected output and the price range.
4. **See** the finished lots with a shelf-life countdown and the sale option.
5. **Sell** before expiry, or dispose of a spoiled lot and learn from it.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Start a batch | Finishing Bench > "New batch" | Recipe, stem lot, quantity | Consumes stems, books labour, creates a finished lot with a shelf-life date |
| Package | Finished lot > "Package" | Lot, wrap style | Adjusts presentation and price within the published band |
| Sell finished goods | Markets > Gift & Florist buyer > "Sell" | Finished lot, quantity | Posts the engine price, debits the lot, writes a receipt |
| Hold in cooler | Finished lot > "Store" | Lot, cooler slot | Slows shelf-life loss if a cooler is available |
| Dispose expired | Finished lot > "Dispose" | Lot | Posts the disposal charge and clears the lot |
| View recipe card | Finishing Bench > recipe | - | Shows inputs, yield, labour, shelf life and price |
| Pick stem lot | New batch dialog > Stem lot | Picker of on-hand lots with grade, stems left and made-on day; a lot below the recipe's grade requirement is disabled with the reason | Caps the batch size at that lot's stems |
| Set batch size | New batch dialog > Quantity | Stepper of whole batches, 1 to the cap set by stems and finishing labour, default 1 | Recomputes stems used, labour minutes and expected bouquets |
| Choose wrap | Finished lot > Package | Select of published wrap styles, default "Standard" | Shows the price change within the published band |

## Screens and panels

- **Workshop card:** raw stem inventory by grade, finished pieces, next expiry badge and a "today's best seller" hint.
- **Finishing Bench:** recipe tiles with a picture, input summary, labour minutes, output count, shelf life and published price range; a batch dialog with a stem picker.
- **Finished Lot card:** product name, inherited grade badge, quantity, made-on date, shelf-life countdown ("5 of 10 days left"), storage condition and price preview.
- **Sale dialog:** the published price, any grade adjustment, quantity and net proceeds, with a note that the price comes from the market, not the player.
- **Recipe detail:** a flow strip - stems -> finishing -> finished goods -> buyer - with each stage's cost and value.
- **Empty state:** "No finished goods yet. Bunch your stems at the bench to make your first bouquet."

## Feedback and consequences

- **Before commitment:** stems consumed, labour cost, expected output, shelf life and price range.
- **After commitment:** journal line ("Made 24 bouquets (A grade) - shelf life 10 days"), inventory delta and labour posting.
- **Warnings:** "This finished lot expires in 2 days", "Made from cull stems - it will sell at a heavy discount", "No cooler space; shelf life is ticking faster".
- **Never hide:** that shelf life is running, the grade inherited from the source stems, or why a sale was refused.
- **In-dialog receipt:** after a batch or a sale the dialog stays on the result - outcome line, stems consumed, labour posted, finished pieces with their shelf-life date, and net proceeds - with "Do another" and "Done" instead of closing into a toast.
- **The deal before commitment:** the Review step restates stems in, labour, expected output, shelf-life start, price range and cash before -> after, with each projection tagged "(estimate)"; one batch never starts from a single click.

## Progression and unlocks

- **New player:** the bench opens after the first flower harvest; the tutorial is "Make your first bouquet".
- **Mid game:** wreaths, gift boxes and a cooler unlock; repeat customers start asking for specific styles.
- **Later:** the AI cockpit adds a production-vs-waste view, and the workshop can take small standing orders.

## Failure and recovery

- "This lot has passed its shelf life and can't be sold. Dispose of it or learn from it for next time." -> button "Dispose".
- "Not enough A-grade stems for this recipe." -> button "Pick another recipe" with a suggested alternative.
- "The finishing labour crew is fully booked today." -> button "Queue for tomorrow".
- Expired and refused lots stay visible in the workshop with their reason and date.

## Workers and automation

- Finishing labour is a work order that can be assigned to crew; the crew panel shows the hours and the effect on the batch.
- A cooler monitor can warn before a finished lot expires.
- AI mode: the cockpit shows batches started, stems consumed, finished lots sold or wasted, and why.

## Accessibility and comfort

- Keyboard path from Workshop card -> recipe tile -> batch dialog -> confirm, with focus trapping and visible focus.
- Grade and expiry use icon plus text, never color alone.
- Countdowns are written in days and hours, and are also available as a plain sentence for screen readers.
- Recipe tiles have text descriptions, not image-only labels.
- Reduced motion disables the wrapping animation; numbers use tabular figures with units.
- At 360 px the recipe tiles stack in one column and the batch dialog becomes a bottom sheet with sticky actions; no horizontal overflow, and the quantity stepper, wrap picker and lot rows keep 44 px targets.
- Axe stays free of serious/critical findings on the bench and both dialogs, and each control's name matches its visible label ("Stem lot, A grade, 120 stems left", not a lot id).

## Player mental model and learnability

- **Prerequisites:** the student knows stems have grades and that a finished good is made from inputs at a processing station.
- **Likely misconception:** a bouquet is worth more automatically. Shelf life runs from the moment it is made, so the finished lot must carry a countdown and an inherited grade from the first second.
- **First success:** make one bouquet from A-grade stems, read the shelf-life countdown, and sell it before it wilts.
- **Teaching order:** pick a recipe, preview inputs and shelf life, run a batch, package and sell, then meet an expired lot.
- **Safe practice:** the first bouquet tutorial uses a small batch and a buyer who is available that day.

## Usability risks

- **Letting finished goods expire on the shelf** - prevention: the countdown appears on the lot, the workshop card and a 2-day warning; recovery: "Sell now" or "Dispose" with the charge shown.
- **Selling a cull-stem bouquet as premium** - prevention: the inherited grade badge is on the finished lot and the warning names the heavy discount; recovery: the sale preview shows the actual price before confirmation.
- **Starting a batch without enough A-grade stems** - prevention: the recipe tile shows the grade requirement and the stem picker caps at available; recovery: "Pick another recipe" suggests an alternative.
- **Typing a price for finished goods** - prevention: the sale dialog states the price comes from the market; recovery: the receipt shows the settled engine price.
- **A batch capped silently by labour or stems** - prevention: the quantity stepper shows "max 6 today" with the reason (stems left or crew hours) and stops there; recovery: the field explains the cap and offers "Queue for tomorrow" instead of accepting a number it will trim.
- **The shelf-life countdown reading "0 days" on a lot that still has hours** - prevention: the countdown shows days and hours plus a plain sentence ("expires this afternoon"); recovery: the sale dialog re-checks the lot at confirm and either settles or explains the block.

## Emotional experience and pacing

- **Before:** creative anticipation - what can I make from this field?
- **During:** focused craft as inputs, labour and shelf life are weighed.
- **After:** pride in a premium piece; a small loss when something wilts.
- **Peak and ending:** the finished lot appearing with its grade badge is the peak; the sale receipt before expiry is the ending. Remove the feeling that wilting is sudden or unfair.

## Juice and feedback moments

- **Batch complete** (level 2): the bouquet card assembles while the shelf-life countdown starts; reduced motion: instant card and countdown; sound: ribbon pull, opt-in.
- **Shelf-life warning** (level 1): the countdown turns amber at two days with a dispose hint; reduced motion: static amber text; sound: none.
- **Sale receipt** (level 2): net proceeds count up and the lot empties; reduced motion: final net; sound: none.
- **Expired lot** (level 2): the lot greys with "expired" and the disposal charge appears; reduced motion: static state; sound: none.

## Open questions

- Is a ten-day shelf life the right pressure, or should it vary more by recipe?
- Should packaging change price enough to matter, or is it cosmetic?
- Do students learn the grade-inheritance rule better from a warning or from a discounted receipt?

## Acceptance criteria

- [ ] A student can start a batch, inspect a finished lot and sell it without reading JSON or a tool name.
- [ ] The preview shows stems consumed, labour, expected output and shelf life before the batch starts.
- [ ] A bouquet made from cull stems is visibly discounted and never sells as premium.
- [ ] An expired lot cannot be sold, and the block explains the disposal option.
- [ ] The shelf-life countdown is visible on the lot and in the workshop card.
- [ ] The published price is used; a player-entered price has no effect and the UI says so.
- [ ] Every batch and sale appears in the journal/inbox and can be inspected.
- [ ] A failed batch or sale leaves stems, cash and inventory unchanged.
- [ ] No raw tool name, JSON or lot id appears on the bench; stem lots and finished lots are chosen by name, grade and quantity.
- [ ] Every number is bounded and unit-labelled: batch size is whole and capped by stems and labour, countdowns show days and hours, and a price range is tagged "(estimate)".
- [ ] Current state sits beside the choice: stems by grade on hand, cooler slots free and cash before -> after in the batch dialog.
- [ ] The batch dialog ends in an in-dialog receipt (stems consumed, labour posted, output with shelf-life date) with "Do another" and "Done".
- [ ] A 360 px render of the bench and both dialogs has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- The bouquet and wreath recipe definitions (yields, costs, published prices, shelf-life bands) are processing/catalog data; the UI renders them.
- Shelf-life spoilage share, labour rate and the expiry block are engine rules; the UX shows the outcome.
- Grade preservation from source stems is engine truth; the UI displays the inherited grade.
- The finished-good market price and buyer availability come from the market systems.
