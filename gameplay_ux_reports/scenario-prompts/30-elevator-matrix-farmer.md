# Elevator-matrix farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/30-elevator-matrix-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Market desk shows real elevator capacity, queue and fee facts, a buyer net estimate, a haul/settle wizard and a settlement ticket that reconciles, but the ranked elevator matrix is explicitly not projected into the turn context, there is no haul-day header or missed-window tray, and no season view compares realized prices with the alternatives that were on the board.

## What the prompt asks for

- A Market desk with a Haul day header, the elevator matrix table, the lot strip, a delivery booking card, the scale ticket and a missed-window tray, plus the Grain sale wizard for the spot path.
- Every eligible buyer with bid, basis or premium, moisture disposition, drying and shrink, freight, queue wait and remaining capacity - ranked by delivered net per bushel for the actual lot.
- The best-net row explained when it beats a higher posted bid.
- A booking and haul chain that never orphans or double-books a truck.
- A readable ticket: grade discounts, shrink, drying, dockage, defects and premiums itemized, each marked estimate or settled, reconciling to cash and remaining lot quantity.
- Standing that changes later terms after a missed window or rejected load, visibly.
- A season view of net-of-haul realized prices versus alternatives.
- Plain-language refusals for `SLOT_FULL`, `NOT_AT_ELEVATOR` and `DELIVERY_REQUIRED`, never raw codes.
- Warnings for moisture above the dry target, the wet-holding clock, queue longer than the window, a slot nearly full, low buyer capacity and a missed window.
- A deal visible before commitment: best and worst net, freight, queue range, capacity, moisture disposition and paid bushels.
- An in-dialog receipt with deductions, paid bushels, net dollars, cash posted once, remaining bushels and "Haul another load".
- Keyboard table navigation with the card view at 360 px, units, non-colour ranking, reduced motion, 8th-grade copy and axe-clean dialogs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Market desk with Haul day header, matrix, lot strip, booking card, ticket, missed-window tray | partial | partial | no | Market desk `market-desk.tsx:577`; header chips `720-730`; BuyerBoard `market-depth.tsx:255-460`; DestinationBoard `destination-board.tsx:45-160`; haul wizard `haul-settle-wizard.tsx:15-268`; no tray |
| Ranked elevator matrix (bid, basis, moisture, shrink, drying, freight, queue, capacity, net) | partial | partial | no | Net-by-buyer estimate `market-depth.tsx:318-384`; matrix explicitly not published `haul-plan.ts:121-150`; the tool exists server-side `logistics.ts:807-900` |
| Best-net row explains why it beats a higher posted bid | partial | partial | no | One sentence names the best open buyer `market-depth.tsx:370-383`; no bid-versus-net explanation |
| Lot strip with moisture, grade, storage days, risk badge, select for matrix | partial | partial | no | Saleable lots table with quality detail, PHI and wet-holding chips `market-depth.tsx:55-220`; not a strip, and Sell does not select for the matrix |
| Booking card: destination, day, bushels, freight estimate, queue estimate, compare link | partial | partial | no | Haul wizard lot/delivery steps `haul-settle-wizard.tsx:107-268`; quantity input only `194-212`; destination rows `destination-board.tsx:76-129` |
| Missed-window tray with penalty, standing change, rebook | no | no | no | No missed-window surface; only a generic `CLOSED`/status read in records `contractor-desk.tsx:26`-style patterns |
| Scale ticket itemized with source, paid bushels, net, settled stamp | partial | partial | no | `SettlementTicketBoard` groups base/adjustments/memo/fees/net with estimate text `market-depth.tsx:421-530`; waterfall and check `settlement-preview.ts:292-390`; posted receipts `market-depth.tsx:548-618` |
| Ticket reconciles to cash and remaining lot bushels | partial | partial | no | `reconcileTicket` compares net with posted `ticket-reconcile.ts:40-73`; grain sale wizard shows the remainder `grain-sale-wizard.tsx:222-233`; not in the haul receipt |
| Season realized price versus best alternative and total haul cost | no | no | no | No market season block in the season recap |
| Inspect standing and its effect on price/terms | partial | partial | no | `BuyerCard` and standing multipliers `market-depth.tsx:289-317`; lot standing line `lot-quality.ts:60-72` |
| Sell spot with scheduling | yes | yes | no | Grain sale wizard `grain-sale-wizard.tsx:38-286`; catalog `action-catalog.ts:711-714` |
| Haul a load / book delivery | partial | partial | no | Delivery stages and action map `haul-plan.ts:5-24`; booking list `haul-settle-wizard.tsx:213-260` |
| Settle at the elevator | partial | yes | no | Catalog `action-catalog.ts:738-742`; wizard next step `haul-settle-wizard.tsx:65-75` |
| Rejection codes as plain sentences | yes | yes | partial | `DELIVERY_REQUIRED` `language.ts:34`; `SLOT_FULL` and `NOT_AT_ELEVATOR` `language.ts:217-220`; AI trace shows the raw code `decision-trace-panel.tsx:273-294` |
| Warnings: moisture, wet clock, queue vs window, slot full, low capacity, missed window | partial | partial | no | Wet-holding and quality in the lot table `market-depth.tsx:129-148`; slot status `destination-board.tsx:96-129`; no queue-vs-window or missed-window warning |
| Deal visible before commitment: best/worst net, freight, queue range, capacity, paid bushels | partial | partial | no | `haulEstimate` rows `haul-plan.ts:35-74`; queue days and fees `destination-board.tsx:60-87`; no best/worst, range or paid-bushel estimate |
| In-dialog receipt with deductions, paid bushels, net, cash once, remaining bushels, repeat | partial | partial | no | Shared receipt stage `action-dialog.tsx:883-930`; haul wizard preview is an estimate ticket `haul-settle-wizard.tsx:107-150`; no repeat action |
| Empty state ("No lots ready to haul...") | no | no | n/a | No such empty state; destination board has a no-slots line `destination-board.tsx:97-99` |
| AI job view with ranking reads, bookings, hauls, settlements, codes | no | no | partial | Decision trace by domain with rejections `decision-trace-panel.tsx:163-238,273-294` |
| Keyboard matrix navigation, 360 px card view, units, non-colour rank, axe | partial | partial | n/a | Tables with scoped headers `market-depth.tsx:82-99`; card view not implemented; rank badges absent; shared reduced motion `global.css:216` |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The matrix is not projected. `haul-plan.ts:121-150` says in as many words that `get_elevator_matrix` ranks buyers but its result is not in the turn context, that per-buyer capacity lives inside the tool, and that distances, moisture and grade discounts are not in the observation. The tool exists (`logistics.ts:807-900`) and a "Rank buyers" button opens it (`destination-board.tsx:139-148`), but the result comes back as a generic tool result, not a matrix.
- The buyer comparison is a single net/unit scaled by standing (`market-depth.tsx:318-384`, `lot-quality.ts:342-364`). It carries no bid, basis, moisture disposition, shrink, drying, freight or queue per buyer, so the "arithmetic clicks" moment is missing.
- Best-net reasoning is one sentence (`market-depth.tsx:370-383`).
- No haul-day header. The Market desk's chips are commodity count, inventory value, saleable lots, contracts, positions and tickets (`market-desk.tsx:704-711`); no wet-holding clock, open slots or standing chip.
- No missed-window tray: nothing persists a missed delivery, its penalty or its standing change, so the failure is a toast at best.
- The lot strip is a full table with a details row (`market-depth.tsx:55-220`); it is good, but clicking a lot does not drive the matrix, and the only per-row verb is Sell.
- The booking surface is split: the wizard picks a lot and a booking, the board lists slots, and the quantity field is the only input (`haul-settle-wizard.tsx:194-212`). Day defaults to an existing booking's due day, not the next open slot.
- The deal before commitment is thin: quantity, net quote, gross, handling (`haul-plan.ts:35-74`). There is no best/worst destination, no queue range, no paid-bushel estimate and no moisture disposition.
- The ticket is strong but lives in the Market desk, not in the wizard's receipt; paid bushels are not a line, and remaining bushels after settlement are not shown with it.
- Standing has no change history and no effect preview; a missed window changes later terms invisibly.
- No season view of realized net per load versus the best alternative, and no total haul cost.
- No empty state that explains the matrix once grain exists.

## Proposed UX

- **Market desk -> Haul day.** Header chips: lots ready with moisture and grade, wet-holding clock, open slots today, next window, standing chip, cash and NAV.
- **Lot strip:** one compact row per lot - crop, bushels, moisture, grade, days held, risk badge. Selecting a lot drives the matrix.
- **Matrix table:** one row per eligible buyer, sorted by net: elevator, bid, basis/premium, moisture disposition, shrink, drying, freight, queue hours, capacity left, net per bushel. The best row carries "Best net" and one line: "beats the top bid by $0.18 - 18 cents less shrink". A card view at 360 px puts net first.
- **Booking card:** destination, next open day, bushels defaulted to the lot, freight estimate, queue range, capacity left, paid-bushel estimate and net at the best and worst destination. Confirm books the slot; the same lot cannot be booked twice (the existing booking is shown with a cancel or keep choice).
- **Haul & settle wizard:** lot -> destination -> book -> haul -> settle, each stage a chip. The receipt stage stays in the dialog: each deduction and premium with its source, paid bushels, net, cash posted once, remaining bushels and "Haul another load".
- **Missed-window tray:** one card per missed delivery with the penalty, standing change and a Rebook action; it persists until booked again.
- **Season view:** realized net per bushel by load, the best alternative that was on the board, and total haul cost; a one-sentence lesson.
- **Primary flow:** Market desk -> Haul day -> lot -> matrix -> booking preview -> book -> haul -> settle -> receipt -> season.
- **Empty state:** "No lots ready to haul. Harvest a field or check the storage desk - the matrix ranks buyers once you have grain."

## Data and server needs

- Project `get_elevator_matrix` results into the turn context as typed rows (buyer, bid, basis, moisture disposition, shrink, drying, freight, queue hours, capacity left, net per bushel, rank), or add a typed `ElevatorMatrixView`; today the destination board names the omission (`destination-board.tsx:151-158`).
- Add best/worst net and paid-bushel estimates to the elevator or lot projection so the booking preview does not recompute them.
- Project a missed-delivery record with penalty, standing delta and rebook enabling tool.
- Publish standing change rows (day, delta, cause) for the buyer standing card.
- Add remaining lot bushels to the settlement receipt slice; the engine stores the posted net only (`market-depth.tsx:548-560`).
- Publish queue hours as a range until arrival, and the actual waiting time on the ticket.
- Add a season realized-price block to the season recap projection; do not compute it in the UI.
- Keep ids in the ticket disclosure; the desk names elevators and lots by visible labels (`destination-board.tsx:16-30` already resolves the elevator name).

## Accessibility

- Keyboard path: Market desk -> lot -> matrix row -> booking card -> confirm; focus trapped and restored (`action-dialog.tsx:143`).
- The matrix is a table reachable by arrow keys with Enter opening a buyer's booking and Escape closing with a discard guard; headers are announced with each cell.
- Rank is carried by number, arrow and word ("Best net", "2nd"), never colour alone.
- Units everywhere with tabular figures: bu, %, ¢/bu, $/bu, hours.
- At 360 px the matrix becomes one buyer card per row (net first, then bid and adjustments), the ticket wraps one line per row, and every row action is 44 px tall.
- Reduced motion turns off queue and count-up animations; values are final (`global.css:216`).
- Axe-clean with the booking card open; lot controls are named by crop, bushels and moisture.

## Player mental model and learnability

- **Prerequisites:** grain is sold by weight and quality; buyers pay differently; hauling costs money.
- **Likely misconception:** "The highest posted bid is the best sale." The matrix must put net next to bid and explain the gap on the best row; the ticket is the correction.
- **First success:** comparing two elevators for one lot and seeing the net ranking flip against the bid ranking.
- **Teaching order:** lot moisture and grade -> two-elevator comparison -> freight and queue -> booking and hauling -> the ticket -> missed window and standing.
- **Safe practice:** practice mode with one small lot; the matrix can be read without committing; a booking is inspected before confirming.

## Usability risks

- **The posted bid is read as the net** - prevention: the net column is primary, the bid secondary, with a one-line explanation on the best row; recovery: the ticket reconciles.
- **The queue estimate is read as a promise** - prevention: label it an estimate with a range and update it on arrival; recovery: the ticket shows actual waiting time.
- **A missed window is only a toast** - prevention: the missed-window tray persists with the penalty and standing; recovery: a rebook action.
- **A partially settled lot disappears** - prevention: the lot shows remaining bushels after each settlement; recovery: the lot passport lists every delivery against it.
- **A rejection code is shown raw** - prevention: `SLOT_FULL`, `NOT_AT_ELEVATOR` and `DELIVERY_REQUIRED` render as sentences with the next action (`language.ts:34,217-220`); recovery: the refusal keeps the load details.
- **Trust risk: the queue cost is read as settled** - prevention: queue hours and idle cost are estimates until the truck arrives; recovery: the receipt shows actual waiting time.

## Emotional experience and pacing

- **Before:** the morning-of-harvest buzz - trucks, numbers, a decision with money in it.
- **During:** focused comparison and the small tension of the queue; the ticket is the reckoning.
- **After:** satisfaction when the net matches expectation; a wince when shrink eats more than expected.
- **Peak and ending:** the first ticket predicted within a dollar is the peak; the season's realized-price view is the ending. Remove the feeling of being at the mercy of the elevator: every line has a source.

## Juice and feedback moments

- **Net ranking settles** (level 1): the best row's net locks with a quiet highlight and a rank badge; reduced motion: static badge; sound: none.
- **Scale ticket posts** (level 2): deduction rows settle in order and the net counts to its final value; reduced motion: final numbers; sound: a soft elevator bell, opt-in.
- **Delivery window missed** (level 2): a calm amber tray card with the penalty and standing change; reduced motion: static card; sound: one low note, opt-in.
- **First load delivered** (level 3): the lot strip updates, the slot clears and the cash row settles; reduced motion: static final state; sound: a quiet truck chime, opt-in.

## Open questions

- How many elevators can a student meaningfully compare before the matrix needs a "top three only" mode?
- Should moisture disposition be explained before the first wet lot, or discovered at the scale?
- Is standing best explained by a number or by a named buyer reaction?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The matrix ranks buyers by net for the selected lot, with bid, adjustments, freight, queue and capacity visible.
- [ ] The best-net row explains why it beats a higher posted bid.
- [ ] A booking shows freight, queue estimate and capacity before confirm, and cannot double-book the same lot.
- [ ] The scale ticket itemizes every discount, dockage and premium with its source, and reconciles to paid bushels and cash.
- [ ] Remaining lot bushels are visible after a partial settlement.
- [ ] A missed delivery window shows the penalty and standing effect, and a rebook path.
- [ ] Rejection codes appear as plain-language refusals with the next action.
- [ ] No raw elevator, lot or tool id is shown on the Market desk or the ticket; ids live only in the ticket disclosure.
- [ ] Bushels, day and quantity are bounded, unit-labelled and defaulted from the lot and slot.
- [ ] The booking card shows freight, queue range and capacity, and settlement ends on an in-dialog receipt with a repeat action.
- [ ] The Market desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the matrix row.
- [ ] A test names the behaviour: the best-net row always explains its rank against the highest posted bid.

## Core dependencies (out of scope)

- Buyer eligibility, engine bids and basis, moisture disposition, shrink, drying, dockage, defect reveals and paid-bushel math are engine authority.
- Queue throughput and wait, receiving capacity, competitor bookings and freight are engine-simulated state.
- Delivery-miss penalties, standing and reputation effects on later price and terms are engine rules.
- Elevator settlement, paid bushels and cash posting are engine settlement; the UI displays them and never recomputes them.
- Any value the engine does not publish (for example a buyer's future bid) keeps an honest unavailable state instead of a UI estimate.
