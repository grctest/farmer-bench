# Florist direct bunch sales - gameplay UX prompt

> Adapted from `prompts/sales-prompts/59-florist-direct-bunch-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Become the florist's favourite grower: cut fresh stems, bunch them neatly, deliver the grades the shop accepts, and build a standing that turns a good premium into a great one - while the labour and the daily bunch limit keep the business honest.

## Goals

- Make price discovery transparent: the player sees the base flower price, the grade adjustment, the standing-scaled premium and the bunching labour in one breakdown before selling.
- Make capacity a visible, understandable limit: a daily bunch meter fills as the player sells and resets each day.
- Teach that a florist only takes certain grades: an off-grade bunch is blocked with a clear reason, not silently priced as top grade.
- Make standing a relationship the player can grow: on-time deliveries raise it, late ones lower it, missed ones hurt a lot.
- Keep the labour real: bunching and delivery cost money, and that cost is shown, not hidden inside the price.
- Guarantee that a sale settles once and that trying to name your own price changes nothing.

## Where it appears

- **Guided Farm:** a "Florist" buyer card in the Market board, a Bunch Lot screen, standing badge on the buyer card, and suggestion cards ("Your zinnias are ready to bunch", "The florist has capacity left today").
- **Manual:** More Tools > Markets > Direct sales, with a schema-driven sell form, an entity picker for the lot, and a channel detail panel for capacity, grades and labour.
- **AI cockpit:** a delivery job view showing the sale tool calls, the quote breakdown, the standing change and any rejected attempt.

## Core loop

1. **Notice** the Florist card: today's remaining bunch capacity, accepted grades, your standing band and headline premium.
2. **Choose** a bunch lot and a quantity that fits the capacity.
3. **Confirm** in the sale dialog showing the full price breakdown and the labour charge.
4. **See** the settlement, the standing change and the capacity meter drop.
5. **Plan** tomorrow's cut or another buyer with a plan-queue chip.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Bunch stems | Bunch Lot > "Bunch" or harvest chore | Lot, stems per bunch | Creates bunch lots with a grade and a dated lot id, booking bunching labour |
| Sell bunches | Market board > Florist > "Sell" | Lot, quantity (bounded by capacity) | Posts the engine-derived quote net of labour, debits the lot, moves standing |
| View capacity | Florist card | - | Shows bunches sold today and remaining |
| View standing | Florist card > Standing tab | - | Shows the score, band and recent delivery outcomes |
| Book a delivery slot | Florist card > "Book slot" | Day, slot | Reserves a morning or afternoon delivery window |
| Compare buyers | Market board > "Compare" | Lot | Side-by-side quotes from the florist and other outlets |

- **Lot picker:** the bunch lot is chosen from the Bunch Lot list by crop, grade badge and stems left, never by a lot id; a cull lot stays listed and disabled with "grade not accepted" beneath it.
- **Quantity field:** a whole-bunch field bounded by the smaller of the lot and the remaining daily capacity, with a "max" shortcut that fills to that bound and the net updating live.
- **Delivery slot picker:** a select over the open morning/afternoon slots with the date on each option, defaulted to the next slot; the price is read-only with the note "The florist's price comes from the market".

## Screens and panels

- **Florist buyer card:** shop name and portrait, standing stars with a band label, headline premium, today's capacity bar (sold / limit), accepted grade chips (A, B, C), labour rate per bunch, and the next delivery slot.
- **Sale dialog:** a receipt-style breakdown - base price, grade adjustment, standing premium, subtotal, bunching labour, net - with a quantity field capped at the smaller of the lot and the remaining capacity.
- **Bunch Lot detail:** stems, bunches, grade badge, vase-life days left, storage condition and a "grade reasons" expander (stem length, blooms, turgor, damage).
- **Standing tab:** a small line chart of standing over time and a list of deliveries with on-time, late or missed labels.
- **Capacity strip:** on the Market board, one strip per direct buyer showing remaining capacity, so the player can compare at a glance.
- **Empty state:** "No florist in town yet. Grow cut flowers and the florist will visit your market board."

## Feedback and consequences

- **Before commitment:** the full breakdown, the standing premium at the current score, the labour charge, and a warning if the lot will lose grade by tomorrow.
- **After commitment:** journal line ("Sold 120 A-grade bunches to Bloom & Co: 18% premium at standing 72, labour $36.00, net $214.80"), a receipt in the inbox, and the standing delta with its reason.
- **Warnings:** "Only A, B and C grades are accepted - this lot is cull", "The florist has 40 bunches of capacity left today", "Deliveries have been late twice - standing is falling".
- **Never hide:** that a price typed in by the player is ignored, that labour is deducted, and why a delivery was marked late or missed.
- **In-dialog receipt:** the sale ends in place - the seal, base, grade, standing premium, labour and net as money lines, the standing delta and the capacity after - with "Sell another lot".
- **Deal visible before commitment:** the full breakdown (base, grade adjustment, standing premium, labour, net), the capacity remaining and the grade-warning are together above Confirm, so the florist's deal is legible before it is accepted.

## Progression and unlocks

- **New player:** the florist appears after the first flower harvest; the tutorial walks "Bunch your first stems" -> "Deliver to the florist".
- **Mid game:** standing bands unlock better premiums and a second slot; a second florist buyer can appear as the town grows.
- **Later:** cooler storage and a delivery van reduce spoilage and labour; the AI cockpit unlocks a buyer-relationship view.

## Failure and recovery

- "The florist only accepts A, B or C grade bunches. This lot is cull - send it to compost instead." -> button "Route to compost".
- "Daily capacity is used up (2,400 of 2,400 bunches). Try again tomorrow or use another buyer." -> button "See other buyers".
- "This delivery was late, so standing fell by 2." -> button "View delivery history".
- "The lot spoiled in storage before delivery." -> the lot is marked and the player can dispose of it.
- Every failed attempt leaves the lot and cash unchanged and stays visible in the journal.

## Workers and automation

- Bunching and delivery appear as work orders assignable to crew; the crew panel shows hours and shortages.
- A hired driver shortens the delivery slot requirement and cuts the late risk; the automation never hides the manual delivery action.
- A cooler monitor can warn when a held lot is close to spoiling.
- AI mode: the cockpit lists which deliveries the model made, the standing outcome and why it chose one buyer over another.

## Accessibility and comfort

- Keyboard path from Market board -> Florist card -> sale dialog -> confirm, with visible focus and dialog focus trapping.
- Standing, capacity and grade use text plus icon, never color alone.
- Capacity is given as both a bar and a number ("1,240 / 2,400 bunches").
- The standing chart has a text summary and a table option.
- Reduced motion stops the flower-bunch animation; amounts use tabular figures and clear currency formatting.
- Keyboard: the Florist card, sale dialog fields, slot picker and Confirm are reachable in order; Escape closes the sale dialog with a discard guard once a quantity is typed and returns focus to the lot row.
- At 360 px the breakdown and standing tab stack in one column with no horizontal overflow; the capacity bar keeps its "1,240 / 2,400 bunches" label and the stepper and Confirm keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows a flower lot has a grade and that a florist is a buyer with a price per bunch.
- **Likely misconception:** the player can negotiate the price. The quote is engine-derived, so the sale form must state that a typed price is ignored while still showing the full breakdown.
- **First success:** bunch the first stems and deliver one accepted-grade lot to the florist within the daily capacity.
- **Teaching order:** bunch, read the price breakdown, check capacity and grade, sell, then read the standing change.
- **Safe practice:** the first delivery is guided, within capacity, and at a grade the florist accepts, so standing only goes up.

## Usability risks

- **Trying to sell an off-grade or cull bunch** - prevention: the lot shows its grade badge and the florist card lists accepted grades (A, B, C); recovery: the block card offers "Route to compost" or another buyer.
- **Blowing past the daily bunch capacity** - prevention: the quantity field is capped at the smaller of the lot and remaining capacity; recovery: "See other buyers" for the overflow.
- **Typing a price and expecting it to stick** - prevention: the price field is read-only with a note "The florist's price comes from the market"; recovery: the receipt shows the engine quote that settled.
- **Losing standing without knowing why** - prevention: the standing tab lists on-time, late and missed deliveries; recovery: the delta line links to the delivery history.
- **A disabled lot with no visible reason** - prevention: a cull lot says "grade not accepted - A, B or C only" in text under its row; recovery: the row offers "Route to compost" or another buyer.
- **The capacity bar read as infinite** - prevention: the quantity field is capped and the bar shows "1,240 / 2,400 bunches" with the reset day; recovery: "See other buyers" for the overflow.
- **The premium read as guaranteed** - prevention: the standing premium is labelled with the current score and band; recovery: the receipt shows the premium actually applied and the standing delta that caused it.

## Emotional experience and pacing

- **Before:** pride in a fresh cut and a little performance anxiety.
- **During:** concentration on grade, capacity and labour as the breakdown fills in.
- **After:** satisfaction at a premium earned; a fair sting when a late delivery drops standing.
- **Peak and ending:** the standing premium rising on the receipt is the peak; the delivery log entry is the ending. Remove the feeling that the price was arbitrary.

## Juice and feedback moments

- **Sale confirm** (level 2): the bunch glyph leaves the lot and the capacity bar drops while net counts up; reduced motion: instant bar and final net; sound: snip, opt-in.
- **Standing change** (level 2): the star band animates up or down with the reason line; reduced motion: instant band and reason; sound: none.
- **Capacity strip** (level 1): remaining bunches update per buyer as the player compares; reduced motion: same; sound: none.
- **Off-grade block** (level 1): the grade chip and the accepted-grade list highlight the mismatch; reduced motion: same; sound: none.

## Open questions

- Is a daily bunch cap legible to a new student, or does it need a "sold today / limit" sentence everywhere?
- Should standing losses ever feel good, e.g., a warning that lets the player recover before a miss?
- Do players understand that bunching labour is charged separately from the flower price?

## Acceptance criteria

- [ ] A student can bunch and sell flowers to the florist without reading JSON or a tool name.
- [ ] The price breakdown shows base, grade, standing and labour before the sale is confirmed.
- [ ] An off-grade bunch is blocked with a named reason and a next action.
- [ ] The daily bunch capacity is visible before and after each sale.
- [ ] Standing changes are shown with the delivery outcome that caused them.
- [ ] A price typed in by the player has no effect, and the UI says so.
- [ ] The result is visible in the journal/inbox and can be inspected from the buyer card.
- [ ] A failed delivery leaves cash, inventory and standing unchanged and explains why.
- [ ] No lot id, buyer id or tool name appears on the buyer card or sale dialog; lots are picked from a named list.
- [ ] The quantity is bounded by lot and capacity, unit-labelled in bunches, and the price is read-only with the note that it comes from the market.
- [ ] The full breakdown and remaining capacity are visible before Confirm, and an off-grade lot shows its reason.
- [ ] The sale ends in an in-dialog receipt that reconciles to the capacity bar and standing tab, with "Sell another lot".
- [ ] The sale flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- The exact standing-to-premium formula, labour minutes per bunch and the daily capacity value are engine calibration; the UI displays stable published values.
- Which grades each florist accepts, and the florist's catalog entry, are catalog truth.
- Standing derivation from persisted misses and bookings is an engine rule; the UX trusts and displays the outcome.
- Storage decay and vase life come from the postharvest systems; the UI shows remaining days and condition.
