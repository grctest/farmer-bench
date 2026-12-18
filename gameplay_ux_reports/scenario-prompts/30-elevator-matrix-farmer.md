# Elevator-matrix farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/30-elevator-matrix-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The haul chain now has a real home: a Settlement desk with a Guided haul & settle wizard, a Destinations board that publishes per-slot capacity, queue days, handling, freight and idle cost, a delivery-queue table, buyer cards with delivery standing and miss penalty, an itemized settlement ticket with a ticket-vs-posted reconciliation, and persisted settlement receipts. The Market desk carries saleable lots, a standing-based net comparison, the Grain sale wizard with a price ladder, moisture gate and remaining-bushels line. The heart of the prompt is still missing: the ranked elevator matrix is not projected into the turn context (the tool exists but returns a generic tool receipt), there is no Haul day header, no best-net explanation against a posted bid, no missed-window tray, no season view, and the in-dialog receipt does not show the itemized ticket or the remaining lot bushels.

## What the prompt asks for

- A Market/Market-desk surface with a Haul day header (lots ready, wet-holding clock, open slots today, next delivery window, standing chip, cash, NAV).
- An elevator matrix for the selected lot: every eligible buyer with bid, basis/premium, moisture disposition, shrink, drying, freight, queue hours, capacity left and net per bushel, ranked on net and sortable, with the best net highlighted and its reason explained.
- A lot strip that selects the lot driving the matrix.
- A booking card with destination, day, bushels, freight estimate, queue estimate and a compare-all-destinations link; bushels bounded by lot and slot; day defaulted to the next open slot; current capacity, queue and freight shown beside the choice.
- A Book → Haul → Settle chain that never orphans or double-books a truck, with truck and driver shown when assigned.
- A scale ticket that itemizes grade discounts, shrink, drying, dockage, defects and premiums, each marked estimate or settled, with paid bushels and net, reconciling to cash and remaining lot bushels.
- Standing and its effect on later price and terms, visibly changed by a missed window or rejected load.
- A season view: realized net per bushel by load against the best alternative that was on the board, plus total haul cost.
- Warnings for moisture above the dry target, the wet-holding clock, queue longer than the window, a slot nearly full, low buyer capacity and a missed window.
- A deal visible before commitment: best and worst net, freight, queue range, capacity, paid-bushel estimate and moisture disposition.
- An in-dialog settlement receipt with each deduction and premium, paid bushels, net, cash posted once, remaining bushels and a repeat action.
- Plain-language refusals for `SLOT_FULL`, `NOT_AT_ELEVATOR` and `DELIVERY_REQUIRED` with the next action, and a journal record that preserves the load details.
- Keyboard matrix navigation (arrows, Enter, Escape with discard guard, focus return), a 360 px card view, non-colour ranking, units and tabular figures, reduced motion, 8th-grade copy with first-use explanations and an axe-clean Market desk.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Haul day header (lots ready, wet clock, open slots, next window, standing chip) | partial | partial | no | Market chips are Commodities, Inventory value, Saleable lots, Open contracts, Positions/options, Tickets awaiting settlement (`market-desk.tsx:955-962,995-1006`); Settlement chips are Open tickets, Unsettled contracts, Buyers, Grain in inventory (`settlement-desk.tsx:271-276`). Wet holding is per lot (`market-depth.tsx:167-180`); no slots-today, next-window or standing chip. |
| Elevator matrix ranked on net with bid, basis, moisture disposition, shrink, drying, freight, queue, capacity | partial | partial | no | The tool exists (`logistics.ts:789-937`; "Rank buyers" `action-catalog.ts:1163-1169`) but is not projected: `haul-plan.ts:131-147` names the omission and `destination-board.tsx:187-193` renders it as "not published". The only net comparison is the lot quote scaled by standing (`lot-quality.ts:345-367`; `market-depth.tsx:593-691`). The elevator slice publishes slots, capacity, queue and fees only (`observe.ts:2471-2498`; `observe-views.ts:1941-1977`). |
| Best-net row explains why it beats a higher posted bid | partial | partial | no | One sentence names the best open buyer by net estimate (`market-depth.tsx:674-684`); the comparison table has no bid column and no rank badge (`market-depth.tsx:622-673`). The matrix tool computes `rankingBypassed` and per-buyer premium/basis (`logistics.ts:894-919`) but that never reaches a screen. |
| Lot strip selects the lot for the matrix | partial | partial | no | Lots are a table with quality detail, PHI and wet-holding (`market-depth.tsx:244-374`); comparison uses a separate dropdown (`market-desk.tsx:1271-1287`) and the only row verb is Sell (`market-depth.tsx:228-237`). The haul wizard's lot buttons do drive its Destinations board (`haul-settle-wizard.tsx:160-193`). |
| Booking card (destination, day, bushels, freight, queue, compare link) | partial | partial | no | Wizard picks lot and existing booking, then opens the action form (`haul-settle-wizard.tsx:195-266`); fields are Lot, Destination, Quantity, Delivery day (`action-fields.ts:713-718`). Destination options read "Elevator <id>" and "Slot <id>" (`entity-options.ts:394-413`). Day is optional and defaults to today server-side (`logistics.ts:650`), not the next open slot; the form has no lot/slot max (`action-fields.ts:716`). Freight, queue and capacity sit on the board above (`destination-board.tsx:117-151`) and one preview line (`haul-settle-wizard.tsx:140-145`), not beside confirm. No compare-all link. |
| Book → Haul → Settle chain without orphaning or double-booking | partial | partial | no | Stages map from booking status (`haul-plan.ts:9-25`) and the wizard opens the next link (`haul-settle-wizard.tsx:57-63,81-95`); the engine refuses over-booking and overlapping reservations (`SLOT_FULL` `logistics.ts:679-693`; reservations `615-635,996-1015`). The UI never shows an existing booking on the same lot with a cancel-or-keep choice, and no truck or driver appears on the card. |
| Scale ticket itemized with source, estimate/settled, paid bushels, net, settled stamp | partial | partial | no | `SettlementTicketBoard` groups base/adjustments/memo/fees/net and tags estimate rows (`market-depth.tsx:776-836`; `settlement-preview.ts:31-50,196-243`); the Settlement desk builds a receipt from record fields with estimate/settled basis and reconciles ticket vs posted (`settlement-desk.tsx:115-144,565-626`). The in-dialog receipt is the generic tool receipt: the engine returns `ticketLines`, `paidQuantity` and `settlementTicket` (`logistics.ts:2066-2162`) but the UI flattens scalar keys only (`action-dialog.tsx:984-1007`) and prints arrays as `[object Object]` (`outcome-banner.tsx:596-609`). The in-dialog ticket is always stamped "estimate - not a promise" (`game-flows.tsx:104-138`). |
| Ticket reconciles to cash and remaining lot bushels | partial | partial | no | `reconcileTicket` compares net with posted (`ticket-reconcile.ts:37-66`) and the desk shows Ticket net / Posted / Difference (`settlement-desk.tsx:578-626`). Persisted receipts store the posted net only and say so (`observation.ts:900-939`; `market-depth.tsx:919-923`). Remaining lot bushels after settlement are not returned on the receipt (`logistics.ts:2066-2162`); the sale wizard shows the remainder before selling (`grain-sale-wizard.tsx:235-239`). |
| Standing and its effect on later price and terms | partial | partial | no | Buyer cards show score, band, price and payment multipliers, delivery standing and the miss penalty (`buyer-card.tsx:39-92`; `market-depth.tsx:471-521`; `settlement-desk.tsx:515-540`); the penalty is applied at settlement (`logistics.ts:1599,1789`). No standing change history or before/after preview exists (`protocol.ts:1243-1259` carries no history). |
| Missed-window tray with penalty, standing change and rebook | no | no | no | Nothing persists a missed delivery. The only trace is the Delivery-miss penalty fact on the buyer card (`buyer-card.tsx:52-65`) and the engine's penalty fund (`market-system.ts:993-1015`); there is no rebook action. |
| Season view: realized net per load vs best alternative, total haul cost | no | no | no | The season recap has no grain-marketing block (`game/season-recap.ts`); the Market desk's forward view is the futures curve and store-or-sell advice (`market-desk.tsx:522-616,1315-1317`). |
| Sell spot through the Grain sale wizard | yes | yes | no | Wizard with lot picker, quantity validation, price ladder, sale gate, remainder and channel choice (`grain-sale-wizard.tsx:42-294`); `sell_spot` action (`action-catalog.ts:712-717`). |
| Sell spot with haul scheduling | partial | partial | no | The engine supports `scheduleHaul=true` (`markets-tool-sell-spot.ts:344-362`) but the form exposes only crop, quantity, lot and advice signal (`action-fields.ts:707-712`; required keys `373-376`). |
| Rejection codes as plain sentences with the next action | partial | partial | partial | `DELIVERY_REQUIRED`, `SLOT_FULL` and `NOT_AT_ELEVATOR` have sentences (`language.ts:39,223-226`) and the banner leads with them (`outcome-banner.tsx:451-489`). The raw code still prints under the banner (`outcome-banner.tsx:611-615`), as a badge in the inbox (`inbox-card.tsx:126`), and beside the trace explanation (`decision-trace-panel.tsx:214-218,335-341`). |
| Warnings: moisture, wet clock, queue vs window, slot full, low capacity, missed window | partial | partial | no | Moisture gates and drying remedy appear in the sale gate (`sale-estimate.ts:189-300`; `sale-gate-banner.tsx:109-129`); wet holding and PHI are per lot (`market-depth.tsx:167-180`); slot status reads Open / Nearly full / Full today (`haul-plan.ts:120-129`; `destination-board.tsx:49-51`). No queue-vs-window, low-buyer-capacity or missed-window warning. |
| Deal visible before commitment: best/worst net, freight, queue range, capacity, paid bushels, moisture disposition | partial | partial | no | Haul preview shows quantity, net quote, gross, handling and a drying note (`haul-plan.ts:37-76`; `haul-settle-wizard.tsx:114-148`). The action preview shows the dry-run result (`action-dialog.tsx:506-540`); the sale wizard adds a price ladder and gate (`grain-sale-wizard.tsx:123-174`). No best/worst destination, queue range, paid-bushel estimate or moisture disposition. |
| In-dialog receipt with deductions, paid bushels, net, cash once, remaining bushels, repeat | partial | partial | no | The dialog ends on a receipt stage with a seal and "Do another" (`action-dialog.tsx:1043-1134,1127-1131`); cash before/after shows only when the tool publishes both keys (`action-dialog.tsx:1010-1026`), which `settle_elevator` does not (`logistics.ts:2066-2162`). No "Haul another load" and no remaining bushels. |
| Empty state explaining the matrix once grain exists | no | no | no | Only "No saleable lots in storage" (`market-depth.tsx:266`; `haul-settle-wizard.tsx:155-158`) and "No delivery bookings on file" (`settlement-desk.tsx:419`); nothing explains that the matrix ranks buyers once grain exists. |
| AI job view of ranking reads, bookings, hauls and settlements | no | no | partial | The cockpit is a job runner with a job list (`AIScreen.tsx:414-416,726-729`) and the run transcript carries the decision trace grouped by domain (`decision-trace-panel.tsx:190-400`); logistics calls appear with rejected codes explained. No haul-specific job view, booking ledger or matrix rendering exists. |
| Keyboard path, 360 px card view, non-colour rank, units, 44 px targets, reduced motion, glossary, axe | partial | partial | partial | Focus trap/return (`use-focus-trap.ts:7-59`) and Escape discard guard (`action-dialog.tsx:262-271`) exist; Settlement tabs use roving tabindex with arrows (`settlement-desk.tsx:246-264,368-397`); reduced motion is global (`global.css:216-231`). But there is no matrix keyboard interaction or card view (wide tables scroll inside `overflow-auto`: `market-depth.tsx:289`; `settlement-desk.tsx:421`), row actions are 24-28 px (`button.tsx:24-25`; `market-depth.tsx:229-236`), and the Sell button is named only by lot id while the row shows crop, quantity and moisture (`market-depth.tsx:232,342`). |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but not the full requirement; no = nothing player-facing exists.

## Gaps

- **The matrix never reaches the screen.** `get_elevator_matrix` computes exactly what the prompt wants - ranked destinations with disposition, net revenue, premium, basis, discount, drying, transport, queue wait, idle cost, accepted/deferred and remaining capacity, plus the chosen buyer's realized price and ticket lines (`logistics.ts:789-937,914-933`) - but the turn context carries none of it (`haul-plan.ts:131-147`). Pressing "Rank buyers" opens the action form and the result comes back as a generic receipt; `destinations` is an array of objects and renders as `[object Object]` (`outcome-banner.tsx:596-609`).
- **Net comparison is standing-only.** `buyerComparison` scales one lot quote by each buyer's standing multiplier (`lot-quality.ts:345-367`) and the desk says so (`market-depth.tsx:685-689`); bid, basis, moisture disposition, shrink, drying, freight and queue do not vary per buyer on any screen.
- **No best-net reasoning or rank.** The best open buyer is named in one sentence (`market-depth.tsx:674-684`); no row carries "Best net", "2nd" or an arrow, and there is no posted bid to compare against.
- **The haul chain is split across desks.** The Market desk has lots, buyers and the sale wizard (`market-desk.tsx:1257-1310`); booking, hauling, settling and receipts live on the Settlement desk (`settlement-desk.tsx:353-414`). A player never sees one "Haul day" surface with lots, slots, window and standing together.
- **Booking form lacks current state.** The form has Lot, Destination, Quantity and Delivery day (`action-fields.ts:713-718`); capacity, queue and freight are one line in the wizard preview (`haul-settle-wizard.tsx:140-145`) and the destination board above, not next to the inputs. Delivery day defaults to today (`logistics.ts:650`) instead of the next open slot, and quantity is not bounded by the lot or the slot in the form (`action-fields.ts:716`).
- **No missed-window recovery.** A missed delivery only shows up as a cash penalty on the buyer card (`buyer-card.tsx:52-65`); there is no tray, standing delta or rebook link.
- **No season ending.** Nothing compares realized net per load with the alternatives that were on the board, so the prompt's "know if it paid" loop has no surface.
- **The receipt is generic, not a ticket.** The engine returns itemized `ticketLines`, `paidQuantity` and `settlementTicket` (`logistics.ts:2066-2162`); the dialog receipt flattens scalar keys (`action-dialog.tsx:984-1007`), caps the banner at 12 detail rows (`outcome-banner.tsx:174,218-227`) so the later ticket keys never show, and prints structured values as `[object Object]`.
- **Ids lead everywhere.** Lot rows, buyer rows, slot rows and destination options are labelled by id (`market-depth.tsx:213,448-450`; `destination-board.tsx:38`; `entity-options.ts:400-412`), which contradicts the prompt's "no raw elevator, lot or tool id on the desk or ticket".
- **Published facts unused.** `deliverySlots` and `operatingHoursPerDay` are in the observation (`observe.ts:2490-2493`; `observe-views.ts:1969-1971`) but no component reads them.

## Proposed UX

- **Haul day header.** One band above the lots on the Market desk: lots ready with moisture and grade, the oldest wet-holding clock, open receiving slots today, the next delivery window, a standing chip and cash/NAV. Sources already exist per lot and per slot; only the aggregation is new.
- **Matrix table.** One row per eligible buyer sorted by net: elevator name, bid, basis/premium, moisture disposition, shrink, drying, freight, queue hours, capacity left, net per bushel. Rank column carries a number, an arrow and a word ("Best net", "2nd"). The best row expands one line: "Beats the top bid by $0.18 - 18¢ less shrink and $0.04 less freight."
- **Lot strip.** One compact row per lot - crop, bushels, moisture, grade, days held, risk badge - and selecting it drives the matrix. Reuse the existing lot table data; drop the separate comparison dropdown.
- **Booking card.** Destination, next open day, bushels defaulted to the lot and capped by the slot, freight estimate, queue as a range, capacity left, paid-bushel estimate and net at the best and worst destination, all beside Confirm. If the lot already has a booking, show it with Cancel or Keep instead of letting a second one start.
- **Haul & settle wizard.** Lot → destination → book → haul → settle, each stage a chip, with truck and driver named on the haul card or "No truck assigned" plus the assignment action.
- **Receipt.** Keep the settlement in the dialog: each ticket line with its source, estimate/settled stamp, paid bushels with unit, net, cash posted once (before → after), remaining lot bushels and "Haul another load".
- **Missed-window tray.** One persistent card per missed delivery with penalty, standing delta and a Rebook action that reopens the booking form on the same lot and destination.
- **Season view.** In the season recap: realized net per bushel by load, the best alternative that was on the board that day, total haul cost and one sentence of lesson.
- **Empty state.** "No lots ready to haul. Harvest a field or check the storage desk - the matrix ranks buyers once you have grain."

## Data and server needs

- Project the `get_elevator_matrix` result into the turn context as typed rows (buyer, bid, basis, premium, disposition, shrink, drying, freight, queue hours, capacity left, net per bushel, rank) or add an `ElevatorMatrixView` beside `ElevatorView` (`observe.ts:2471-2498`; `protocol.ts:1292+`). Today the destination board names the omission (`destination-board.tsx:187-193`).
- Publish best/worst net and a paid-bushel estimate for the selected lot and slot so the booking preview does not recompute them in the UI.
- Publish queue hours as a range before arrival and the actual waiting time on the ticket; `queueWaitHours` exists in the matrix and settlement payloads (`logistics.ts:898,2155`) but no range or actual is labelled.
- Add remaining lot bushels (and the paid-bushel unit) to the settlement receipt slice; `settle_elevator` returns `paidQuantity` and `ticketLines` (`logistics.ts:2066-2162`) but the persisted receipt keeps only the net (`observation.ts:900-939`).
- Surface `deliverySlots` and `operatingHoursPerDay` from the elevator slice in the booking form (`observe-views.ts:1969-1971`).
- Expose `scheduleHaul` as a visible option on `sell_spot` (`markets-tool-sell-spot.ts:344-362`; `action-fields.ts:707-712`).
- Add a missed-delivery record (day, buyer, bushels, penalty cents, standing delta, rebook-enabling tool) to the observation; the engine already keeps the penalty fund (`market-system.ts:993-1015`).
- Add a season realized-price block to the season recap projection instead of computing it in the UI.

## Accessibility

- **Keyboard:** The action dialog traps focus, restores it and guards Escape with a discard prompt (`use-focus-trap.ts:7-59`; `action-dialog.tsx:262-271`); Settlement tabs use arrow keys with roving tabindex (`settlement-desk.tsx:246-264`). Missing: the arrow-key matrix with Enter to book and Escape returning to the row, because no matrix exists.
- **Names:** Sell buttons are named only "Sell lot <id>" (`market-depth.tsx:232,342`) while the visible row shows crop, bushels and moisture; destination options read "Elevator <id>" and "Slot <id>" (`entity-options.ts:400-412`).
- **No colour-only state:** Slot status carries words (Open / Nearly full / Full today, `destination-board.tsx:49-51`), suspended buyers add "· suspended" (`market-depth.tsx:650-653`), and the haircut prints "-$x" or "full" (`market-depth.tsx:182-190`). Net ranking has no rank word at all yet.
- **Units and figures:** Most tables use tabular figures and units (bu, %, $/bu, $/h) (`destination-board.tsx:40-42,127-135`; `market-depth.tsx:730-751`), but `paidQuantity` on the receipt has no unit and the matrix columns do not exist to align.
- **360 px:** No card view for the lot table or buyer comparison; wide tables rely on inner `overflow-auto` (`market-depth.tsx:289`; `settlement-desk.tsx:421`) and the comparison table is a plain 6-column table (`market-depth.tsx:622-673`). Row actions are 24-28 px (`button.tsx:24-25`), under the 44 px target.
- **Reduced motion:** Global `prefers-reduced-motion` and `data-motion` rules disable animations and transitions (`global.css:216-231,263-270`), so any count-up or stamp added later must use the same classes.
- **Axe:** No automated run was allowed for this static pass. Structurally the tables use scoped headers, the Settlement tabs are a labelled tablist, and dialogs are labelled (`action-dialog.tsx:307-316`); the unverified risks are the missing caption on the saleable-lots table and the id-only accessible names above.

## Player mental model and learnability

- **Prerequisites:** Grain sells by weight and quality, buyers pay differently, and hauling costs money. The desk teaches the first only through the quality detail fold (`market-depth.tsx:124-165`).
- **Likely misconception:** "The highest posted bid is the best sale." The current comparison shows no bid at all, so it cannot correct this; the matrix must put net next to bid and explain the gap on the best row.
- **First success:** comparing two elevators for one lot and watching the net ranking flip against the bid ranking - impossible until the matrix is projected.
- **Teaching order:** lot moisture and grade → two-elevator comparison → freight and queue → booking and hauling → the ticket → missed window and standing. Today the flow starts at lot quality, skips the comparison, and jumps to a generic action form.
- **Safe practice:** the matrix can be read without committing and the action dialog previews with a dry run before confirm (`action-dialog.tsx:424-428,506-540`); there is no practice lot dedicated to the first haul.

## Usability risks

- **The posted bid is read as the net** - prevention: net column primary, bid secondary, one-line explanation on the best row; recovery: the ticket reconciles line by line. Today there is no bid and no explanation, so the risk is unmitigated.
- **The queue figure is read as a promise** - prevention: label queue hours as an estimate with a range and refresh on arrival; recovery: the ticket shows actual waiting time. Today `queueDays` is one bare number (`market-depth.tsx:709-716`) and `queueWaitHours` never reaches a labelled surface.
- **The receipt looks complete but is generic** - prevention: render the itemized `ticketLines` with estimate/settled stamps and remaining bushels; recovery: reconcile against the posted net on the Settlement desk. Today arrays collapse to `[object Object]` (`outcome-banner.tsx:596-609`) and the ticket is always stamped estimate (`game-flows.tsx:132`).
- **A missed window changes terms invisibly** - prevention: a persistent tray with penalty and standing delta; recovery: rebook from the tray. Today only the penalty amount on the buyer card hints at it (`buyer-card.tsx:52-65`).

## Emotional experience and pacing

- **Before:** the morning-of-harvest buzz is muted - the Market desk opens on prices and chips, not on "lots ready, window closing, one decision".
- **During:** comparing buyers is a calm read of one net estimate per buyer; there is no arithmetic to watch click, because bid, shrink, drying and freight never appear together.
- **After:** the settlement receipt gives satisfaction through the posted net and reconciliation badge, but the wince moment (shrink eating more than expected) is hidden behind `[object Object]` and a 12-row cap.
- **Peak and ending:** the first ticket predicted within a dollar is the intended peak and the season realized-price view the ending; neither is supported. Remove the feeling of being at the mercy of the elevator by keeping every line sourced - partially done on the Settlement desk, missing in the dialog.

## Juice and feedback moments

- **Net ranking settles** (level 1): the best row's net locks with a quiet highlight and a rank badge; reduced motion: static badge; sound: none. Not implemented - no rank badge exists.
- **Scale ticket posts** (level 2): deduction rows settle in order and the net counts to its final value; reduced motion: final numbers (`global.css:216-231`); sound: soft elevator bell, opt-in. The receipt uses `fb-rise` (`action-dialog.tsx:1065`) but has no ordered line reveal or count-up.
- **Delivery window missed** (level 2): a calm amber tray card with penalty and standing change; reduced motion: static card; sound: one low note, opt-in. Not implemented.
- **First load delivered** (level 3): the lot strip updates, the slot clears and the cash row settles; reduced motion: static final state; sound: quiet truck chime, opt-in. The persisted receipt board updates (`market-depth.tsx:856-926`) but no celebration is attached.

## Open questions

- How many buyers can a student compare before the matrix needs a "top three only" mode, and should that be a default or a toggle?
- Should moisture disposition be explained before the first wet lot, or discovered at the scale ticket?
- Is the standing effect best explained by a number (the multipliers) or by a named buyer reaction after a missed window?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation (the action dialog does: `action-dialog.tsx:470-505`).
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The matrix ranks buyers by net for the selected lot, with bid, adjustments, freight, queue and capacity visible.
- [ ] The best-net row explains why it beats the highest posted bid.
- [ ] A booking shows freight, queue estimate and capacity before confirm, and cannot double-book the same lot.
- [ ] The scale ticket itemizes every discount, dockage and premium with its source and reconciles to paid bushels and cash.
- [ ] Remaining lot bushels are visible after a partial settlement.
- [ ] A missed delivery window shows the penalty and standing effect, and a rebook path.
- [ ] Rejection codes appear as plain-language refusals with the next action, with no raw code on the desk, banner or inbox.
- [ ] No raw elevator, lot or tool id is shown on the Market or Settlement desk or the ticket; ids live only in the ticket disclosure.
- [ ] Bushels, day and quantity are bounded, unit-labelled (bu, ¢/bu, $/bu) and defaulted from the lot and the next open slot.
- [ ] The booking card shows freight, queue range and capacity, and settlement ends on an in-dialog receipt with remaining bushels and a repeat action.
- [ ] The desks are axe-clean, have no horizontal overflow at 360 px with a card view, and Escape returns focus to the matrix row.
- [ ] A test names the behaviour: the best-net row always explains its rank against the highest posted bid.

## Core dependencies (out of scope)

- Buyer eligibility, engine bids and basis, moisture disposition, shrink, drying, dockage, defect reveals and paid-bushel math are engine authority; the UI displays them and never recomputes them.
- Queue throughput and wait, receiving capacity, competitor bookings and freight are engine-simulated state owned by the logistics receiving domain (`logistics.ts:110-189`).
- Delivery-miss penalties, standing and reputation effects on later price and terms are engine rules (`market-system.ts:993-1015`).
- Elevator settlement, paid bushels and cash posting are engine settlement (`settle_elevator` `logistics.ts:1406-2163`); the UI only displays the result.
- Any value the engine does not publish (a buyer's future bid, a queue range) keeps an honest unavailable state instead of a UI estimate.
