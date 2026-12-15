# Forage, seed and byproduct sales - gameplay UX prompt

> Adapted from `prompts/sales-prompts/58-forage-seed-byproduct-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Run the hay-and-seed side of the farm: cut, bale and store forage, pay for a quality test so buyers trust the bale, and sell it at the price it deserves. Along the way the player learns which things on a farm are products you sell and which are inputs you only buy.

## Goals

- Make hay quality legible: an untested lot has a plain base quote, and a tested lot visibly moves up or down with its quality score.
- Make the seed rule honest and kind: seed is bought from the input shop and never appears as a sale opportunity, so no player wastes a season looking for a seed buyer.
- Give livestock byproducts a clear home: show which byproduct lots exist, whether a buyer is available today, and what they pay.
- Keep the economics trustworthy: one quote, one settlement, no phantom revenue lines in cash or net worth.
- Teach storage: hay that sits too long loses value, so selling at the right time is a real decision.

## Where it appears

- **Guided Farm:** a "Forage & Seed" card on the farmstead map, a Hay Lot detail screen, suggestion cards ("Your hay is dry - bale it", "Get your hay tested before you sell"), journal entries and inbox results.
- **Manual:** More Tools > Markets for the hay sale and byproduct sale, the Shop for seed, and Holdings for stored lots, with schema-driven forms and an entity picker for the lot.
- **AI cockpit:** a marketing job view showing the tool calls on the lot (test, sell), the reasoning summary, the resulting cash and inventory deltas, and any rejected call with its plain-language reason.

## Core loop

1. **Notice** the Forage card: hay tonnes in storage, days held, moisture state and an "untested" badge.
2. **Choose** to bale, test or sell an existing lot, or to buy next season's seed.
3. **Confirm** in the action dialog that shows the test fee, the expected quality band and the buyer quote before and after.
4. **See** the settlement ticket, the journal line and the updated cash and storage.
5. **Plan** the next cut or the next sale with a plan-queue chip ("Sell hay after the holiday price bump").

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Bale hay | Field action or Hay Lot > "Bale" | Field, baling work order | Creates hay lots in storage and books the labour |
| Test hay (RFV) | Hay Lot > "Test quality" | Lot, lab option | Posts the test fee, returns a quality score and band, and refreshes the buyer quote |
| Sell hay | Market board > Forage buyer > "Sell" | Lot, quantity | Posts the engine quote as cash, debits the lot, writes a settlement ticket |
| Order seed | Shop > Inputs > Seed | Seed product, quantity, delivery day | Debits cash and schedules the seed delivery |
| Sell livestock byproduct | Holdings > Byproducts > "Sell" | Byproduct lot, buyer | Posts the quote if a buyer exists, otherwise explains why not |
| Move hay to storage | Holdings > Storage | Lot, destination | Moves the lot; storage condition affects later price |

- **Lot picker:** the hay lot is chosen from the holdings list by cut date, tonnes and quality badge, never by a lot id; a committed lot stays listed and disabled with "already committed to a sale" beneath it.
- **Sale quantity:** a whole-ton field bounded by the lot, with a "max" shortcut and a unit chip; the per-ton quote and the settlement preview (gross, fees, net) update live beside it.
- **Seed order form:** the seed product is a picker from the shop catalog and the quantity is a bounded whole-number field with the delivery day derived and shown, not typed.

## Screens and panels

- **Forage & Seed card:** hay tonnes, lots held, average days in storage, seed on hand, and a one-line tip ("Tested hay sells for what it is worth").
- **Hay Lot detail:** crop, cut date, tonnes, moisture, storage condition, quality badge (Untested or a score with a band label), and history of tests.
- **RFV test result:** the score as a big number, a plain band ("Prime", "Good", "Fair", "Poor"), one sentence on what it means, and the price effect versus the base quote.
- **Forage buyer dialog:** buyer name and standing, per-ton quote, a quantity field with a "max" shortcut, and a settlement preview (gross, fees, net).
- **Seed shop card:** price per unit, delivery estimate, and a persistent "Input only - seed is not sold back" note.
- **Byproduct panel:** rows for each byproduct lot with a "Buyer available" or "No buyer today" badge and the per-unit quote.
- **Empty state:** "No hay stored yet. Cut and bale forage first - the Forage buyer pays more for tested hay."

## Feedback and consequences

- **Before commitment:** the test fee and the price band you might reach, the exact buyer quote, the quantity and the net proceeds; for seed, the total cost and delivery day.
- **After commitment:** journal lines ("Hay tested: RFV 142 (Prime) - quote rose from $90 to $118 per ton"), a settlement ticket, cash and inventory deltas, and an inbox receipt.
- **Warnings:** "This hay has been in storage 40 days and is losing quality", "No byproduct buyer in town today", "This lot is already committed to a sale".
- **Never hide:** that untested hay sells at the base quote, that seed has no sale value, and the reason a byproduct cannot be sold.
- **In-dialog receipt:** the test and the sale both stay in place as receipts - the seal, RFV score and band or tonnes and net as lines, cash and inventory deltas - with "Sell another lot".
- **Deal visible before commitment:** the test dialog shows the fee, the likely quality band and the quote before and after in one block; the sale dialog shows the exact quote, quantity, fees and net before Confirm.

## Progression and unlocks

- **New player:** tutorial objectives "Bale your first hay" -> "Test a lot" -> "Sell your first hay load".
- **Mid game:** extra storage and the byproduct buyer directory unlock as the farm grows; a quality history chart appears after three tests.
- **Later:** the AI cockpit adds a marketing filter once the player has used AI mode, and byproduct buyers rotate by season.

## Failure and recovery

- "This hay lot is already sold. Pick another lot or wait for the next cut." -> button "Choose another lot".
- "Seed is an input. There is no buyer for it - plant it instead." -> button "Plant seed".
- "No byproduct buyer is available today. It can wait in holdings, but watch storage." -> button "Check other buyers".
- "That quantity is more than the lot holds." -> the field is capped with the maximum shown.
- Every rejection stays in the journal with the reason and the next valid action, and no cash moves on a failed attempt.

## Workers and automation

- Baling, hauling and testing appear as work orders that can be assigned to crew or queued in the plan queue.
- The crew panel shows who is assigned, hours and what is skipped when nobody is free.
- A hay storage monitor automation can raise a quality-decay warning; it never auto-sells.
- AI mode: the cockpit shows which lots the model chose to test or sell, which it skipped and why.

## Accessibility and comfort

- Full keyboard path from farmstead map -> Forage card -> lot -> test/sell dialog -> confirm, with a visible focus ring and a focus trap in dialogs.
- Quality bands are never color-only: each carries a label and an icon.
- Numbers use units and tabular figures ("142 RFV", "8.4 tons", "$118 per ton").
- The price chart has a text summary and a data-table alternative.
- Reduced motion disables the settlement-ticket animation; dialog copy stays at an 8th-grade reading level with jargon explained in tooltips.
- At 360px the buyer dialog's quantity row, preview and lot history stack in one column with no horizontal overflow; the quantity stepper and "max" shortcut keep 44px targets and the RFV/ton figures use tabular numerals.
- Escape closes the test or sale dialog with a discard guard when a quantity was typed, and focus returns to the lot row that opened it.

## Player mental model and learnability

- **Prerequisites:** the student knows hay is cut and baled from a field and that a market quote is per ton.
- **Likely misconception:** seed can be sold like a crop. Seed is an input bought from the shop, so every seed lot must carry "Input only" and any sale attempt must explain and offer "Plant seed".
- **First success:** bale the first hay, pay for an RFV test and watch the buyer quote rise from the base to the tested price.
- **Teaching order:** bale, test, sell, then read the byproduct buyer rows and the storage-decay warning.
- **Safe practice:** the tutorial objectives walk "Bale your first hay" -> "Test a lot" -> "Sell your first hay load" with no storage loss in the first weeks.

## Usability risks

- **Selling untested hay without realizing it** - prevention: the "untested" badge sits on the lot and the base quote is labeled; recovery: the test preview shows the band and price effect before the fee is paid.
- **Looking for a seed buyer** - prevention: seed rows are styled as inputs, never as sale lots; recovery: "Seed is an input. There is no buyer for it - plant it instead" with a "Plant seed" button.
- **Holding hay until it loses quality** - prevention: the Forage card shows days held and a decay warning at 40 days; recovery: the warning links to the sale dialog with the current quote.
- **Trusting a byproduct row with no buyer** - prevention: each row badges "Buyer available" or "No buyer today"; recovery: "Check other buyers" or hold with a storage warning.
- **A disabled lot with no visible reason** - prevention: a committed lot says "already committed to a sale" in text under its row; recovery: the row links to the pending sale or offers "Choose another lot".
- **The base quote read as the tested price** - prevention: untested lots show "base quote - untested" beside the per-ton number; recovery: the test preview shows the band and the price effect before the fee is paid.
- **A missing buyer quote read as zero dollars** - prevention: rows with no buyer show "no quote today", not $0.00; recovery: "Check other buyers" or hold the lot.

## Emotional experience and pacing

- **Before:** routine curiosity as the hay comes in.
- **During:** focused decision-making - bale, test, sell or store - with the quote moving as quality is revealed.
- **After:** vindication when a tested lot earns more; mild regret when storage decay eats the price.
- **Peak and ending:** the RFV score appearing with its band and higher quote is the peak; the settlement ticket and the emptied lot are the ending. Remove confusion about what is sellable.

## Juice and feedback moments

- **RFV test result** (level 3): the score counts up and the band label ("Prime") stamps beside the new quote; reduced motion: final score and band; sound: lab stamp, opt-in.
- **Quote refresh** (level 1): the per-ton number ticks from base to tested on the buyer dialog; reduced motion: final number; sound: none.
- **Settlement ticket** (level 2): tons and net count out as the lot debits; reduced motion: final net; sound: none.
- **Storage decay warning** (level 1): the days-held chip turns amber with "losing quality"; reduced motion: static warning; sound: none.

## Open questions

- Is RFV the right quality language for students, or does a plain "Prime/Good/Fair" band suffice?
- How quickly should storage decay bite, so the lesson lands without feeling punitive?
- Do byproduct buyers rotate often enough to be worth checking daily?

## Acceptance criteria

- [ ] A student can bale, test and sell hay without reading JSON or a tool name.
- [ ] The tested-versus-untested price difference is shown before the player pays for a test.
- [ ] Seed appears only as a purchase, never as a sale, and any attempt to sell it explains why.
- [ ] Each byproduct row states whether a buyer exists and at what price.
- [ ] Selling hay and byproducts shows a preview and a confirmation, and settles exactly once.
- [ ] The result is visible in the journal/inbox and can be inspected from the lot screen.
- [ ] Stored hay shows age and a quality-decay warning before value is lost.
- [ ] A failed test, sale or seed order leaves the farm unchanged and names the next valid action.
- [ ] No lot id, product id or tool name appears on the Forage card, lot detail or buyer dialog; lots and products are picked from named lists.
- [ ] The sale quantity is bounded by the lot and unit-labelled, and the quote and net are shown before Confirm.
- [ ] An untested lot is labelled "base quote", and a row with no buyer says so instead of showing zero.
- [ ] The test and sale end in in-dialog receipts that reconcile cash and inventory, with a way to do another.
- [ ] The lot-to-sale flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- The exact quality-score-to-price curve, the test cost and the storage spoilage rates are engine calibration; the UI only needs a stable score, band and quote to display.
- Seed being purchase-only is a core input-market rule; the UX reflects it but does not change it.
- Which byproducts have buyers, and their prices, are catalog and engine truth; the UI renders whatever is published.
- Forage storage capacity and the storage-condition model come from the storage systems; the UI shows the effect.
