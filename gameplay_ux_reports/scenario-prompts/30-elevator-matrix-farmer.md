# Elevator-matrix farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/30-elevator-matrix-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a lot strip, a buyer-standing comparison, an elevator queue card, an itemized settlement ticket and a Book -> Haul -> Settle wizard all exist, but there is no ranked elevator matrix with moisture disposition, shrink, drying, freight and capacity per destination, no best-net explanation against the posted bid, no missed-window tray and no season realized-price view.

## What the prompt asks for

- See the whole matrix before hauling: every eligible buyer with bid, basis or premium, moisture disposition, drying and shrink, freight, queue wait and remaining capacity - for the actual lot.
- Rank on net, not headline, and understand why the top posted bid is not always the top net.
- Book and haul cleanly: schedule a delivery slot, haul the load to the right elevator, and never orphan or double-book a truck.
- Settle with a readable ticket: grade discounts, shrink, drying, dockage, defects and premiums itemized, each marked estimate or settled, reconciling to cash and remaining lot quantity.
- Keep standing: a missed window or rejected load changes later terms visibly, not just a notice.
- Know if it paid: a season view of net-of-haul realized prices versus the alternatives on the board.
- A Market desk with a Haul day header, the elevator matrix table, the lot strip, the delivery booking card, the scale ticket and the missed-window tray.
- Plain-language rejection codes (`SLOT_FULL`, `NOT_AT_ELEVATOR`, `DELIVERY_REQUIRED`) with the next action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Haul day header (cash, NAV, lots ready, wet clock, open slots, standing) | partial | partial | no | `market-desk.tsx:435-560` market header and price board; `market-depth.tsx:74-215` lot table has moisture and wet hours; slots and standing sit in separate panels (`market-depth.tsx:337-376`) |
| Elevator matrix ranked by net for a lot | partial | partial | no | `market-depth.tsx:284-321` "Net by buyer · estimate" ranks only by standing multiplier; `lot-quality.ts:321-344` states standing is the only modelled difference; no shrink, drying, freight or capacity per row |
| Moisture disposition, drying and shrink per destination | partial | partial | no | Lot-level moisture and discount (`protocol.ts:647-676`; `lot-quality.ts:76-130`); `haul-plan.ts:64-68` shows a drying offer; no per-elevator disposition |
| Freight, queue wait, capacity left | partial | partial | no | Elevator queue card `market-depth.tsx:337-376` (queue days, booked/capacity, handling, freight/km, queue cost/h); no per-destination split or capacity in the ranking |
| Best-net explanation vs a higher posted bid | no | no | no | No copy anywhere explains the gap; the buyer table has no bid column or reason line |
| Booking card with preview and no double-book | partial | partial | no | `haul-settle-wizard.tsx:95-129` previews quantity x net quote minus handling; booking is opened through `schedule-delivery` (`haul-plan.ts:16-23`); no conflict check against an existing lot booking |
| Haul -> settle with itemized ticket | partial | yes | no | `haul-settle-wizard.tsx:131-241`; `settlement-preview.ts:148-198` itemizes engine settlement keys; `market-depth.tsx:397-457` renders groups with estimate tags |
| Ticket reconciliation to cash and remaining lot | partial | partial | no | `ticket-reconcile.ts:40-80` compares net vs posted; `market-depth.tsx:52-215` shows lot quantity but no remaining-after-partial line |
| Standing changes after a missed window or rejection | partial | no | no | Buyer standing list `market-depth.tsx:271-283` is current band/score/multiplier only; no history or cause |
| Missed-window tray | no | no | no | No component; `integrity-plan.ts:302-329` can read a delivery record's status/due/remaining but nothing surfaces a penalty tray |
| Season realized-price view | partial | no | no | `market-teach.ts:232-` store-or-sell advice and `season-recap.tsx:100-115` generic money rows; no realized vs alternative comparison |
| Plain-language rejection codes | partial | partial | no | Engine codes exist (`tool-codes.ts:220,346,402`); `language.ts:3-30` has none of them, so they fall back to underscored words (`32-38`) |
| AI cockpit job view with rejection codes | no | no | partial | `AIScreen.tsx:98-101` log/timeline; no lot, booking or settlement entity view |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- `market-depth.tsx:284-321` is a buyer-standing table, not an elevator matrix: it has no bid, basis, moisture disposition, shrink, drying, freight, queue or capacity column, so the prompt's central comparison cannot be made.
- The elevator queue is one aggregate card (`market-depth.tsx:337-376`); slots are truncated to six (`348`) and are not tied to the selected lot or to a booking.
- `grain-sale-wizard.tsx:31-35` filters channels to `sell_spot|sell_direct|sell_product` and never shows destination net, freight or queue; the only destination-ish preview is in the haul wizard.
- `haul-plan.ts:31-74` estimates quantity x net quote minus handling - no shrink, drying, dockage or freight line, so the ticket preview cannot teach why the posted bid differs from the net.
- `settlement-preview.ts` and `market-depth.tsx:397-457` can display a full itemized ticket when the engine sends one, but there is no scale-ticket card with a settled stamp or a remaining-lot quantity line.
- There is no missed-window tray and no standing-change history; a penalty can only appear as a record field or a journal line.
- `language.ts:3-30` does not translate `SLOT_FULL`, `NOT_AT_ELEVATOR` or `DELIVERY_REQUIRED`, so a refusal reads as "Slot full." at best and never names the next valid action.
- No season view compares realized net per load with the best alternative that was on the board.
- `glossary.ts:281-287` explains basis, and `344-353` explains elevator, but moisture disposition, shrink, dockage and test weight are only partly covered.
- `AIScreen.tsx:98-101` has no job view; rejections are raw log text.

## Proposed UX

- **Market desk -> Haul day** header: cash, NAV, lots ready with moisture and grade, the oldest wet-holding clock, open slots today, next delivery window and a standing chip. Each chip is a labelled text + number, not a colour dot.
- **Lot strip:** one row per lot with crop, bushels, moisture, grade, storage days and a risk badge; clicking selects it for the matrix and the ticket.
- **Elevator matrix:** one row per eligible destination with columns Bid, Basis/premium, Moisture disposition, Shrink, Drying, Freight, Queue h, Capacity left and **Net/bu**. Sort by net; the best row carries rank 1 and one reason line: "Best net despite the lower bid - 18¢ less shrink and 40 min less queue."
- **Booking card:** destination, day, bushels, freight estimate, queue estimate with a range, capacity check, a conflict line if the lot is already booked, and Confirm. A "compare all destinations" link returns to the matrix.
- **Scale ticket:** gross weight, moisture, test weight, grade, each discount/dockage/premium line with its source, paid bushels, net dollars, a settled stamp, and "Lot left: 1,240 bu" after a partial settlement.
- **Missed-window tray:** a persistent card per missed delivery with the penalty, standing change and a Rebook action; it never disappears as a toast.
- **Standing panel:** band, score, multiplier, and the last three changes with cause.
- **Season view:** realized net/bu by load against the best alternative on the board that day, plus total haul cost.
- **Empty state:** "No lots ready to haul. Harvest a field or check the storage desk - the matrix ranks buyers once you have grain."

## Data and server needs

- Extend `ElevatorView` (`protocol.ts:738-745`) or add a matrix projection: per destination - bid, basis/premium, moisture disposition, shrink %, drying charge, freight, queue estimate, capacity left and net/bu for the selected lot.
- Publish the best-net reason (the dominant adjustment) from the engine so the UI never recomputes a ranking story.
- Add remaining lot quantity and a settled/posted reconciliation to the delivery/ticket records; `ticket-reconcile.ts:40-80` already consumes `netCents` vs `posted`.
- Project missed-window events with penalty cents, standing delta and rebook action id.
- Add standing history (delta, cause, day) to `BuyerStandingView` (`protocol.ts:724-736`).
- Map `SLOT_FULL`, `NOT_AT_ELEVATOR`, `DELIVERY_REQUIRED` and related codes in `language.ts`, each with a next valid action.

## Accessibility

- Keyboard path: Market desk -> lot -> matrix row -> booking card -> confirm; focus trapped and restored.
- No colour-only ranking: rank number, arrow and label ("Best net", "2nd") on every row.
- Units everywhere (bu, %, ¢/bu, $/bu, h) with tabular figures aligned by column.
- The matrix has a card view for narrow screens; ticket lines are readable one per row.
- Reduced motion turns off queue and count-up animation; values are final.
- 8th-grade copy; basis, moisture disposition, shrink, dockage and test weight get first-use glossary entries.

## Player mental model and learnability

- **Prerequisites:** grain is sold by weight and quality; different buyers pay differently; hauling costs money.
- **Likely misconception:** that the highest posted bid is the best sale. The matrix must put the net column next to the bid and explain the gap on the best row; the ticket is the correction.
- **First success:** comparing two elevators for one lot and seeing the net ranking flip against the bid ranking.
- **Teaching order:** lot moisture and grade -> two-elevator comparison -> freight and queue -> booking and hauling -> the scale ticket -> missed window and standing.
- **Safe practice:** practice mode with one small lot; a booking can be inspected before confirming; the matrix can be read without committing.

## Usability risks

- **The posted bid is read as the net** - prevention: the net column is primary, the bid secondary, with a one-line explanation on the best row; recovery: the ticket reconciles.
- **The queue estimate is read as a promise** - prevention: label it an estimate with a range and update it on arrival; recovery: the ticket shows actual waiting time if any.
- **A missed window is only a toast** - prevention: the missed-window tray persists with penalty and standing; recovery: a rebook action.
- **A partially settled lot disappears** - prevention: the lot shows remaining bushels after each settlement; recovery: the lot passport lists all deliveries against it.

## Emotional experience and pacing

- **Before:** the morning-of-harvest buzz - trucks, numbers, a decision with money in it.
- **During:** focused comparison and the small tension of the queue; the ticket is the reckoning.
- **After:** satisfaction when the net matches the expectation; a wince when shrink eats more than expected.
- **Peak and ending:** the first ticket you predicted within a dollar is the peak; the season's realized-price view is the ending. Remove the feeling of being at the mercy of the elevator: every line has a source.

## Juice and feedback moments

- **Net ranking settles** (level 1): the best row's net locks with a quiet highlight and a rank badge; reduced motion: static badge; sound: none.
- **Scale ticket posts** (level 2): deduction rows settle in order and the net counts to its final value; reduced motion: final numbers; sound: soft elevator bell, opt-in.
- **Delivery window missed** (level 2): a calm amber tray card with the penalty and standing change; reduced motion: static card; sound: one low note, opt-in.
- **First load delivered** (level 3): the lot strip updates, the slot clears and the cash row settles; reduced motion: static final state; sound: quiet truck chime, opt-in.

## Open questions

- How many elevators can a student meaningfully compare before the matrix needs a "top three only" mode?
- Should moisture disposition be explained before the first wet lot, or discovered at the scale?
- Is standing-best explained by a number or by a named buyer reaction?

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

## Core dependencies (out of scope)

- Buyer eligibility, engine bids and basis, moisture disposition, shrink, drying, dockage, defect reveals and paid-bushel math are engine authority.
- Queue throughput and wait, receiving capacity, competitor bookings and freight are engine-simulated state.
- Delivery-miss penalties, standing and reputation effects on later price and terms are engine rules.
- Elevator settlement, paid bushels and cash posting are engine settlement; the UI displays them and never recomputes them.
- Any value the engine does not publish (for example a buyer's future bid) keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - `market-depth.tsx:284-321` is a buyer-standing table, not an elevator matrix: it has no bid, basis, moisture disposition, shrink, drying, freight, queue or capacity column, so the prompt's central comparison cannot be made.
  - The elevator queue is one aggregate card (`market-depth.tsx:337-376`); slots are truncated to six (`348`) and are not tied to the selected lot or to a booking.
  - `grain-sale-wizard.tsx:31-35` filters channels to `sell_spot|sell_direct|sell_product` and never shows destination net, freight or queue; the only destination-ish preview is in the haul wizard.
  - `haul-plan.ts:31-74` estimates quantity x net quote minus handling - no shrink, drying, dockage or freight line, so the ticket preview cannot teach why the posted bid differs from the net.
  - `settlement-preview.ts` and `market-depth.tsx:397-457` can display a full itemized ticket when the engine sends one, but there is no scale-ticket card with a settled stamp or a remaining-lot quantity line.
  - There is no missed-window tray and no standing-change history; a penalty can only appear as a record field or a journal line.
  - `language.ts:3-30` does not translate `SLOT_FULL`, `NOT_AT_ELEVATOR` or `DELIVERY_REQUIRED`, so a refusal reads as "Slot full." at best and never names the next valid action.
  - No season view compares realized net per load with the best alternative that was on the board.
  - `glossary.ts:281-287` explains basis, and `344-353` explains elevator, but moisture disposition, shrink, dockage and test weight are only partly covered.
  - `AIScreen.tsx:98-101` has no job view; rejections are raw log text.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
