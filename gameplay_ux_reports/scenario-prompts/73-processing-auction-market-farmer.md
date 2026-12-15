# Processing and auction market - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/73-processing-auction-market-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - livestock can be sent to processing, auctioned or culled through generic action forms, the Market desk carries bounded Culls, Auctions (machines and land) and Disposal slices, and receivables appear in the contract book; but there is no Sale line header, pen strip, processor-versus-auction comparison, processor day queue, auction sheet, movement certificate drawer or exit recap.

## What the prompt asks for

- **See what is ready:** sale-ready head, withdrawal, quarantine and standstill clocks, remaining processor capacity, transport welfare limits and weight-class timing.
- **Choose the outlet on net:** processor slots versus auctions after commission, yardage and shrink, with species-appropriate pricing.
- **Respect every gate:** the same gates across auction, processor delivery, cull, on-farm processing and product sale, with clear rejection and rollback.
- **Weight the decision:** weight advice that informs timing, labelled advisory, never inventing a price or bypassing a gate.
- **Settle once:** auction cash, processor receivables, pickup settlement, inventory lots and fees each post once, and NAV does not double count.
- **Repeat the discipline:** a second sale cycle and a clear view of how misrouting or missed pickups change net cash.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sale line header: ready head, gate clocks, capacity, auction day, cash/receivables | no | no | no | No header; only herd board cards (`animals-desk.tsx:2941-3068`) |
| Herd strip with pens, weight, age, health and gate badge | partial | partial | no | Herd board cards and the herd page `SaleGateBanner` (`herd-plan.ts:853-914`); no pen-level weight/age strip |
| Outlet comparison: processor vs auction net | no | no | no | No livestock comparison; the generic sale wizard offers channels but no side-by-side (`grain-sale-wizard.tsx:63-66`, `:99-118`) |
| Send to processing with a pickup day | partial | partial | no | Verb (`action-catalog.ts:1188-1193`); fields herd, species, head, pickup day, transport (`action-fields.ts:883-893`); the day is a plain number with no capacity |
| Auction with gavel, fees and net | partial | partial | no | Auction verb with head (`action-catalog.ts:1195-1204`); fees are engine-side (`livestock-processing.ts:44-52`, `:540-560`); the Auctions slice covers machines and land only (`observe-views.ts:1489-1540`); no auction sheet |
| Cull at the engine price | partial | partial | no | Cull verb (`action-catalog.ts:1213-1220`); Culls slice (`observe-views.ts:1546-1574`) shown raw (`market-desk.tsx:1129-1133`) |
| Process on farm into product | yes | yes | no | Processing desk for value-added lines (`processing-desk.tsx:691-940`), process-batch verb (`action-catalog.ts:798-804`); slaughter is `send_to_processing` (`:1188-1193`) |
| Sell the finished product | yes | yes | no | Market desk lots plus the sale wizard (`market-desk.tsx:1036-1105`); settlement receipts (`protocol.ts:1382-1400`) |
| The same gate blocks the same pen across outlets | partial | partial | no | Sale gate and sale block (`herd-plan.ts:784-914`); certificate and traceability are "not published" (`:890-903`); transport welfare is engine-side (`livestock-processing.ts:481-522`) and not shown |
| Movement certificate drawer | no | no | no | No certificate readout; the gate says the observation carries none (`herd-plan.ts:890-896`) |
| Settlement tray for auction cash, processor receivables and pickups | partial | partial | no | Settlement receipts (`market-desk.tsx:1105`), receivables (`contract-book.tsx:254-278`, `protocol.ts:1317-1324`), Culls/Disposal slices; pickup settlement is engine-side (`livestock-processing.ts:488-520`) |
| Season exit recap by outlet with NAV | no | no | no | `season-recap.ts:163-177` has a herd-value row only |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- No Sale line header or pen strip: ready head, gate clocks, processor capacity left, next auction day and cash versus receivables are never on one screen (`animals-desk.tsx:2941-3068`).
- No outlet comparison: processor and auction nets, fees, shrink and welfare limits cannot be seen side by side, although the engine computes each (`livestock-processing.ts:44-165`, `:481-560`).
- The processing form asks for a pickup day as a free number (`action-fields.ts:883-893`) while the engine has a finite daily slot ledger (`livestock-processing.ts:143-165`); a full day is discovered as `NO_DELIVERY_SLOT` (`registry-livestock-depth.ts:740`), a code with no plain-language entry in `language.ts`.
- The processor queue verb exists (`registry-livestock.ts:302`, `:3570`) but is not curated, so slot capacity and bookings have no card.
- The auction is a bare head-count form; no reserve, bid range, gavel sheet, commission, yardage or net is previewed, and an unsold pen only returns `AUCTION_UNSOLD` (`language.ts:341`, `registry-livestock-depth.ts:435`).
- Transport welfare limits are engine-side (`livestock-processing.ts:481-522`) but the form does not show the maximum head for the chosen truck or the crowding penalty.
- The movement certificate has no drawer; the gate reports "not published" (`herd-plan.ts:890-896`) and there is no certificate id, origin, destination or missing item.
- Receivables are separated in the contract book (`contract-book.tsx:254-278`) but there is no settlement tray that clears an auction gavel, a processor pickup and a product sale together, and no "cash today vs coming on day N" lane.
- Weight advice exists as `manage_markets action=weight` with a kg field (`action-fields.ts:709-713`, `:260-265`) but is buried in a generic dialog, not on the outlet card, and is not labelled advisory.
- No exit recap of head and net by outlet, blocked sales, missed pickups or NAV.

## Proposed UX

- **Market desk, "Sale line" header:** head ready by species, gate clock chips (withdrawal, quarantine, standstill), processor slots left today, next auction day, cash and receivables.
- **Herd strip:** pens with species, head, average weight, age, health band and a gate badge; selecting a pen opens the outlet card.
- **Outlet comparison card:** two columns - processor (slot availability, price by species, transport limit, receivable date) and auction (expected bid range, commission, yardage, shrink, cash today); each column shows net and what is settled versus estimated.
- **Processor queue:** days with remaining capacity, your bookings, and pickups with status; a full day is disabled with "full" and the next open day named.
- **Auction sheet:** pen offered, reserve, seeded bids (or a range), final gavel, fees and net.
- **Movement certificate drawer:** certificate id, origin, destination, standstill and any missing item.
- **Settlement tray:** auction cash, processor receivables, pickups cleared and product sales, each with a receipt, in "cash today" and "coming on day N" lanes.
- **Season exit recap:** head sold by outlet, net by outlet, blocked sales with reasons, missed pickups and NAV at the end.
- **Empty state:** "No animals ready for sale. A pen becomes sale-ready when its age or cull condition is met."
- **Primary flow:** pen -> outlet comparison -> head -> pickup or auction day -> review -> confirm -> receipt -> settlement tray.

## Data and server needs

- Type the `culls`, `disposal` and `auctions` slices (`protocol.ts:1441-1452`, `observe-views.ts:1489-1607`) and project a livestock-auction slice with gavel, fees and net instead of machines and land only.
- Publish processor capacity per day, your bookings and the next open day from `processorCapacityForState` (`livestock-processing.ts:143-165`), not just a `NO_DELIVERY_SLOT` refusal.
- Add a pickup-day select with capacity to `send_to_processing`, and a head bound from the pen and the transport welfare limit (`action-fields.ts:883-893`).
- Return the auction preview (reference price, bid range, commission, yardage, shrink, net) from the auction handler (`registry-livestock-depth.ts:435`).
- Project the movement certificate per herd (`herd-plan.ts:890-903`) and the transport welfare limit for the chosen truck.
- Project `processor_queue` into a card and add `NO_DELIVERY_SLOT` to the plain-language code map (`language.ts`).
- Keep processor capacity, species pricing, auction bids and reserves, commission, yardage, shrink, gates, welfare limits and settlement engine-owned; the UI shows a value only when the engine publishes it.

## Accessibility

- Keyboard path: Market desk -> pen -> outlet card -> review -> confirm, with focus trapped and restored (`action-dialog.tsx:137`, `:225-228`).
- No colour-only gate status: a badge, an icon and a word with the days remaining.
- Units everywhere: head, kg, lb secondary, $/head, $/cwt, dates written out.
- The outlet comparison has a table view; charts have text summaries.
- Reduced motion turns off gavel and count-up effects; values appear final.
- 8th-grade copy: withdrawal, standstill, yardage, shrink, cull and receivable explained on first use.
- At 360 px the comparison stacks processor over auction with 44 px pen rows, steppers and day chips, and no horizontal overflow.
- Axe serious/critical clean; each gate badge's accessible name includes the days remaining, and table headers match their cells.

## Player mental model and learnability

- **Prerequisites:** animals have value and condition; selling takes time; a worse animal pays less; some animals must not be sold yet.
- **Likely misconception:** "A processor always pays more" or "the gavel is what I get." The comparison shows species-specific price and net after fees on both sides, and the settlement receipt is the correction.
- **First success:** selling one pen at auction and reading the gavel and fees.
- **Teaching order:** read a pen, auction sale, compare processor, a withdrawal block, weight advice, a second cycle.
- **Safe practice:** practice mode with a small cull pen; every outlet has a preview; a blocked sale is non-destructive.

## Usability risks

- **A pen is routed to the wrong outlet** - prevention: the comparison names species, head, weight and both nets before confirm; recovery: the receipt shows where it went.
- **A withdrawal is missed** - prevention: the clock is on the pen badge and the outlet card; recovery: the block card names the treatment and days.
- **The processor receivable is read as cash** - prevention: a separate "coming" lane with a date; recovery: the tray clears it when posted.
- **The auction bid is read as the net** - prevention: the gavel receipt itemizes commission, yardage and shrink; recovery: the comparison explains net.
- **A processor day is disabled with no visible reason** - prevention: a full day shows "full" and the next open day; recovery: the auction alternative is one tap away.
- **Trust risk: a blocked sale consumes the pen anyway** - prevention: the review shows gate status and the confirm is disabled until clear; recovery: the receipt says nothing moved.

## Emotional experience and pacing

- **Before:** the practical calm of knowing your stock.
- **During:** the tension of the gavel and the satisfaction of a clean processor booking.
- **After:** relief when a pen leaves well; a frown when a gate blocks the plan.
- **Peak and ending:** the first pen that clearly sells better at the processor than at auction (or the reverse) is the peak; the season exit recap is the ending. Remove wastefulness: every head has a reason for its route.

## Juice and feedback moments

- **Gavel falls** (level 2): the auction sheet settles the final bid and the net counts; reduced motion: final numbers; sound: a short gavel knock, opt-in.
- **Processor pickup booked** (level 1): the slot row fills and the pickup date locks; reduced motion: static row; sound: none.
- **Receivable collected** (level 2): the tray row clears into cash; reduced motion: static cleared row; sound: soft coin, opt-in.
- **Withdrawal cleared** (level 3): the gate badge opens with a short "sale-ready" mark on the pen; reduced motion: static badge; sound: quiet chime, opt-in.

## Open questions

- Should the player ever see the seeded auction bids before the gavel, or only the range?
- Is weight advice better as a number, a band, or a named reason?
- Does the processor-versus-auction comparison teach better on the first pen or after a loss?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every pen shows withdrawal, quarantine and standstill clocks with days remaining.
- [ ] The outlet comparison shows species-specific price and the full fee breakdown for processor and auction, with cash today versus receivable.
- [ ] Processor slot capacity is finite and visible, and a full day offers a next-day alternative.
- [ ] The same gate blocks the same pen across every outlet, and a blocked sale consumes nothing.
- [ ] Weight advice is labelled advisory and cannot create a price or bypass a gate.
- [ ] Auction gavel, fees and net appear on one receipt, and processor receivables clear once on their date.
- [ ] The exit recap counts head and net by outlet and shows NAV without double counting herds, lots and receivables.
- [ ] No raw tool name, JSON, gate code or auction code appears on the outlet card or receipt; pens, outlets and days are labelled choices.
- [ ] Head is a bounded whole number with its unit and default, capped by the transport welfare limit.
- [ ] A full processor day is disabled with "full" and the next open day named.
- [ ] The review shows both nets, the gates and the pickup or auction day before commitment, and ends in an in-dialog receipt.
- [ ] At 360 px the comparison has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape returns focus to the pen.

## Core dependencies (out of scope)

- Processor capacity, slot scheduling, species pricing, auction bids, reserve, commission, yardage and shrink are engine authority (`livestock-processing.ts:44-560`).
- Sale gates (withdrawal, quarantine, standstill, certificate, deadstock) and welfare limits are engine rules shared across outlets.
- Weight-class advice and market timing come from engine market state; they are advisory only.
- Pickup settlement, receivables, product lots and NAV valuation are engine settlement (`livestock-processing.ts:488-520`).
- Any value the engine does not publish (for example tomorrow's auction bid) keeps an honest unavailable state instead of a UI estimate.
