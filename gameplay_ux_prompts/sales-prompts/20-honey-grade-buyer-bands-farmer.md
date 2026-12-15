# Honey grade and buyer bands - gameplay UX prompt

> Adapted from `prompts/sales-prompts/20-honey-grade-buyer-bands-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Pull golden frames, watch the lab grade your honey, and match each drum to the buyer who will pay the most for it - without overloading a buyer who can only take so much.

## Goals

- Make honey grade legible: moisture, purity and defects become a letter grade with a plain reason and a price band.
- Make buyer standing feel like a relationship: reliable sellers see better bands and bigger orders.
- Make the premium honest: any bonus promised on a buyer card must appear in the quote and on the receipt.
- Teach lot splitting: one big tank often sells better spread across several buyers.
- Keep the market fair: the buyer sets the price, never the player's typed number.

## Where it appears

- **Guided Farm:** the Apiary harvest card, a Honey lot card with grade badge, the Market board's "Honey buyers" card, and the Sell honey dialog.
- **Manual:** the honey sale form, the buyer-standing read panel, and inventory lot rows that show grade, quantity and unit.
- **AI cockpit:** the model's harvest, split and sell calls, each annotated with grade, buyer band, remaining capacity and the price actually realized.

## Core loop

1. **Notice** a honey lot in Holdings: grade B, 640 kg, moisture 18.2%, and three buyers with open bands.
2. **Choose** a buyer by comparing band, remaining capacity, premium chip and net price per kg.
3. **Confirm** the sale in a preview that shows quantity, grade, unit price, premium line, fees and net.
4. **See** the receipt: cash posted, lot reduced, buyer capacity consumed and standing ticked up or down.
5. **Decide next:** split the rest to a second buyer, hold for a better grade, or reinvest in hive care.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Sell honey | Guided Market > Honey buyers > Sell; Manual honey sale form | Lot, buyer, quantity | Engine quote is applied; cash and buyer standing update |
| Split a lot | Sell dialog > "Split across buyers" | Lot, quantity per buyer | Several receipts from one lot, each with its own quote |
| Compare buyers | Honey buyers card | Sort by net, capacity or standing | Buyer list reorders with a net-price column |
| Read standing | Buyer card > standing badge | - | Band, progress to next band and what it unlocks |
| Review grade | Honey lot card > grade badge | - | Grade, band and the moisture/purity reason |
- **Control specificity:** the sell dialog's buyer is a picker showing band and remaining capacity, the quantity stepper is bounded by min(lot, buyer capacity) and defaults to the smaller, and there is deliberately no price field - the quote is read-only text.

## Screens and panels

- **Honey market board:** one card per buyer with name, standing band badge, capacity meter ("200 of 800 kg left today"), premium chip and a net-price range.
- **Honey lot card:** grade badge A/B/C, quantity in kg, moisture and purity bars, and a "best buyer today" hint.
- **Sell dialog:** quantity stepper with "you have 640 kg", buyer picker, a live quote panel and a split tab.
- **Receipt drawer:** gross, premium, fees and net lines, plus the standing change and capacity used.
- **Empty state:** "No honey buyers are open yet. Harvest honey or raise your standing to attract them."

## Feedback and consequences

- **Before commitment:** quoted unit price, premium line, fees and net; the buyer's remaining capacity; the standing change if the sale is on time and complete.
- **After commitment:** receipt lines, journal entry, inbox message, and the buyer card's capacity and standing update.
- **Warnings:** "This buyer can only take 200 kg today", "Grade C honey earns no premium", "Your standing is Bronze - Silver buyers pay +2%", "Selling below your band lowers next week's offer".
- **Never shown:** a premium chip that does not appear in the receipt, or a band label that does not change the price.
- **The deal before commitment:** the sell dialog shows unit price, premium, fees and net beside the next-best buyer's net, so the choice is made on a visible comparison rather than a remembered one.
- **The receipt stage stays in the dialog:** it holds the standing change and capacity used with "Sell another drum" - it is not a drawer that lands elsewhere.

## Progression and unlocks

- **New player:** "Harvest your first honey" -> "Sell to one buyer" -> "Read your grade".
- **Mid game:** standing bands unlock better buyers; splitting unlocks the first time a lot exceeds a buyer's capacity.
- **Later:** multi-buyer contracts, standing history and an AI cockpit comparison of buyer choices across seasons.

## Failure and recovery

- "That buyer is full for today." -> "Choose another buyer or split the lot."
- "Your lot is larger than this buyer's remaining capacity." -> "Split the lot."
- "Honey under treatment withdrawal cannot be sold." -> "View withdrawal window."
- "You cannot enter a price - the buyer's quote is the price." -> the field is disabled and explains why.
- A failed grade shows what lowered it ("moisture 19.1% pulled this to grade C") with a next-harvest tip.

## Workers and automation

- Harvesting, hauling and listing honey are chores; the crew panel shows coverage, and an unstaffed haul appears as a gap with a hire shortcut.
- Late or missed honey deliveries lower buyer standing, shown as a pending penalty on the buyer card.
- In AI mode the cockpit shows each buyer choice and the alternative net prices the model passed over.

## Accessibility and comfort

- Keyboard path: Holdings > honey lot > Sell > buyer > quantity > Confirm; the dialog traps focus and returns it to the lot card.
- Grade and standing use icon + text + shape, never color alone.
- Capacity meters carry a numeric label, not just fill.
- Prices, kg and percentages use tabular figures with units; the buyer table has a text summary and a data-table view.
- Reduced motion disables the honey-drip and pour animations.
- At 360 px the buyer board and the split tab stack to one column with no horizontal overflow, and buyer rows and steppers are 44 px.
- With the sell dialog open axe reports no serious/critical violations, and the capacity meter's accessible name is its numeric label ("200 of 800 kg left today"), matching the visible text.

## Player mental model and learnability

- **Prerequisites:** the student has harvested honey and holds a lot with a quantity in kg.
- **Likely misconception:** the player can name the price, or one buyer can take the whole tank. The sell dialog must have no price field, and the buyer board must show remaining capacity.
- **First success:** grade one honey lot, sell part of it to a buyer whose band pays a premium, and read the receipt line by line.
- **Teaching order:** harvest and grade, read buyer bands and capacity, sell to one buyer, split a lot, then build standing.
- **Safe practice:** the quote is live and read-only until confirm, and a rejected sale leaves the lot intact.

## Usability risks

- **Overfilling a buyer's capacity** - prevention: the capacity meter carries a numeric label and the sale is blocked; recovery: split the lot across buyers from the dialog's split tab.
- **Trusting a premium chip that is not paid** - prevention: a premium appears on the buyer card only if the quote includes it; recovery: the receipt itemizes the premium or its absence.
- **Assuming a typed price is accepted** - prevention: the price field is disabled with a reason ("the buyer's quote is the price"); recovery: the player chooses a buyer or quantity instead.
- **A buyer at zero capacity staying enabled** - prevention: the row is disabled with "full today" written out, and the split tab is offered from the same row; recovery: split the lot or pick another buyer.
- **A lot with no grade read as grade A** - prevention: the lot shows "not graded" and no premium until the lab result exists; recovery: grade it or sell at the base band with the reason shown.

## Emotional experience and pacing

- **Before:** the harvest glow - golden frames and a full extractor.
- **During:** the matching puzzle - which drum to which buyer.
- **After:** satisfaction when a split beats one big sale; honesty when grade caps the price.
- **Peak and ending:** the multi-buyer split receipt is the peak; the buyer standing card after the season is the ending.

## Juice and feedback moments

- **Grade badge** (level 1): the letter and reason appear on the lot; reduced motion: same; sound: none.
- **Sell receipt** (level 2): premium and fees reveal line by line to the net; reduced motion: full receipt; sound: none.
- **Split across buyers** (level 3): several receipts stack and add up to the quantity sold; reduced motion: final stack; sound: none.

## Open questions

- Do students split lots naturally, or only after capacity blocks them?
- Does standing feel earned if prices move only a few percent per band?
- Is a grade C drum better held for a better grade or sold at the base band?

## Acceptance criteria

- [ ] A honey lot shows its grade, the reason and the price band it falls into.
- [ ] The buyer board shows standing band, remaining capacity and any premium before the player commits.
- [ ] The quoted net price equals the cash posted in the receipt.
- [ ] A premium shown on a buyer card appears as a receipt line item, or is not shown at all.
- [ ] A sale larger than a buyer's capacity is blocked with a split suggestion.
- [ ] Splitting one lot across buyers produces separate receipts that add up to the quantity sold.
- [ ] Standing changes only from real sale outcomes and is visible on the buyer card.
- [ ] The player cannot type a price anywhere in the honey sale flow.
- [ ] The result appears in the journal and inbox and can be opened from the receipt back to the lot.
- [ ] Every quantity is bounded by the lot and the buyer's remaining capacity, unit-labelled in kg, and defaults to the smaller of the two.
- [ ] The deal block (unit price, premium, fees, net) is visible before Confirm, and the receipt stage stays in the dialog with the standing change and capacity used.
- [ ] A buyer at zero capacity is disabled with "full today" in text, and the split tab is reachable from the same row.
- [ ] At 360 px the buyer board and split tab have no horizontal overflow, targets are 44 px, and axe is clean with the sell dialog open.
- [ ] A test names that the quoted net equals the posted cash for a split sale.

## Core dependencies (out of scope)

- Grade thresholds for moisture, purity and defects, band cutoffs, premium percentages and buyer capacity bands are engine and catalog calibration.
- Whether standing is global or per buyer, and how it decays, is engine state.
- Hive health and treatment withdrawal timing come from the apiary systems; the sale UI only reflects them.
