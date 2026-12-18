# Elevator buyer - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/workers-14-elevator-buyer.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the sale path already previews a ticket-shaped estimate, applies a moisture and traceability gate, names buyer standing and price multipliers, shows elevator capacity, queue days, per-slot farm bookings and shared slots, and settles through a receipt with a reconciliation check. Since the previous report, the elevator's operating hours and delivery slots are now actually published in `ElevatorView`, `ALREADY_SETTLED` has plain-language copy, the queue block gained ownership attribution plus handling, freight and queue-cost figures, and a persisted settlement-receipts board exists. What is still missing is the player-facing half of that data: no surface renders the hours, the slot board is read-only with no booking or week calendar, the farm's queue position and ETA are not published, the ranked per-buyer net matrix is not projected, the sale estimate still has no freight line, only a one-line drying quote, no negotiation link, and the net/cash-after line is not restated beside Confirm.

## What the prompt asks for

- A grain sale as a transparent ticket: gross, shrink, dockage, grade, handling, freight and net.
- Quality taught: wet grain is rejected or docked, and drying before sale can pay.
- The elevator as a real place: operating hours, finite slots, a queue shared with NPC farms.
- Standing that matters for price and terms, and is earnable.
- The buyer kept a counterparty with no invented person or home life.
- An Elevator screen, a Sell grain flow, a Slot calendar, a Queue board and a Settlement ticket.
- Manual elevator slot, marketing and sale tools with lot, grade and negotiation forms.
- An AI-cockpit sale job view with slot booking, queue, grading, negotiation rounds and the final ticket.
- Before commitment: every deduction as a line with its reason, plus "if you dry first, you'd gain about $X".
- Warnings for wet grain, closed hours and contested slots; after commitment, the queue updates, the ticket posts, and the journal records the net and standing change.
- A ticket that cannot be replayed: the receipt shows "paid" once and stays paid.
- The whole deal itemised before commitment, with net and cash after restated beside Confirm, and the settlement ticket staying in the flow as the receipt with "Sell another".
- Progression from a first spot sale through drying, slots and the queue, negotiation and standing, to multiple buyers and contracts.
- Failure paths for a wet lot, closed hours, a lost or double-booked slot, an excessive dock, a replayed ticket and low standing.
- Hauling can be assigned to a driver or contractor without duplicating the haul run; no automation sells grain without confirmation, though a price target can alert.
- Accessibility: a real ticket table, moisture and grade as numbers plus words, queue position as text plus ETA range, a keyboard slot calendar with a list view, aligned money, reduced motion, keyboard-complete flow, 360 px ticket scrolling inside its region, 44 px targets, axe-clean rows with matching accessible names.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Elevator screen: buyer, standing, hours, capacity, links | partial | partial | partial | Buyer comparison table `market-depth.tsx:642-689`; queue block `market-depth.tsx:707-754`; hours now projected `protocol.ts:1298-1300` but rendered nowhere |
| Slot calendar with booking | partial | partial | partial | Slot rows `market-depth.tsx:718-735` (max 6); destination board `haul-plan.ts:154-209` (7 days); booking only via `schedule_delivery` `logistics.ts:1300-1325` |
| Queue board with position and ETA | partial | partial | partial | Queue days, pooled bookings, per-slot farm bookings and NPC owner `market-depth.tsx:710-735`; no farm position or ETA |
| Sale preview ticket with line reasons | yes | partial | partial | `estimateSale` `sale-estimate.ts:36-144`; ticket `grain-sale-wizard.tsx:123-174`; explanations `settlement-preview.ts:92-103,383-401,422` |
| Moisture, grade, dockage before commit | yes | partial | partial | Rows `sale-estimate.ts:45-121`; gate `sale-estimate.ts:189-299`; gate banner `sale-gate-banner.tsx:48-127` |
| Drying taught and compared | partial | partial | no | One-line drying quote `haul-plan.ts:66-74`; `dry-grain` is a generic tool; drying gate `sale-estimate.ts:266-271`; no dollar comparison |
| Operating hours | no | no | no | Enforced by `schedule_delivery` `logistics.ts:1300-1325`; published in `ElevatorView` `protocol.ts:1298-1300` and `observe-views.ts:1947-1971`; no frontend consumer |
| Standing affects price and terms | yes | yes | partial | Buyer facts `buyer-card.tsx:39-92`; comparison `market-depth.tsx:642-689`; sale badge `grain-sale-wizard.tsx:272-289` |
| Negotiation rounds in the sale flow | partial | partial | partial | Shared room `contract-book.tsx:627-764`; not linked from the sale |
| Ticket cannot be replayed | partial | partial | partial | Engine `logistics.ts:1458`; settled state `settlement-desk.tsx:120-131`; reconcile `ticket-reconcile.ts:41-66`; copy now exists `language.ts:419` |
| Settlement ticket as receipt with paid stamp | yes | partial | partial | `ReceiptSeal` `receipt-celebration.tsx:54-76`; receipt `action-dialog.tsx:1043-1133`; persisted board `market-depth.tsx:856-926` |
| Rejected or docked lot names reason and next action | yes | partial | partial | `ELEVATOR_REJECTED` `language.ts:303-304`; gate remedy `sale-estimate.ts:263-278`; gate banner `sale-gate-banner.tsx:48-127` |
| Empty state | partial | n/a | n/a | "No saleable lots in storage." `grain-sale-wizard.tsx:182-185` |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard; n/a = the mode has no surface for it.

## Gaps

Prior gaps were re-checked one by one against the current code; all remain open unless marked otherwise, and new findings are marked (new).

- (fixed) `ALREADY_SETTLED` now has plain copy: `language.ts:419`.
- (partly fixed) Operating hours are no longer absent from the projection: `ElevatorView` carries `operatingHoursPerDay` and `deliverySlots` (`protocol.ts:1298-1300`), built from the market catalog (`observe-views.ts:1947-1971`). But no file under `src/_astro/src` reads either field, so the player still meets hours only as an `OUT_OF_HOURS` refusal (`logistics.ts:1300-1325`; copy `language.ts:836`).
- The slot board is read-only: at most six slot rows (`market-depth.tsx:718-735`) or seven destination days (`haul-plan.ts:198`), with no week calendar, no Book/Cancel and no link from a slot into `schedule_delivery`.
- Queue position and an ETA range for the farm are not published; the board shows `queueDays`, pooled booked units, `farmBookedUnits` and the NPC `ownerId` (`market-depth.tsx:710-735`), but never where this farm sits in line or how long it will wait.
- The ranked buyer matrix is still deliberately not projected (`haul-plan.ts:131-147`), so comparing net across outlets means leaving the dashboard even though the in-desk comparison table shows standing-scaled net per unit for one lot (`market-depth.tsx:642-689`).
- The sale estimate has no freight line; handling appears only in the haul estimate (`haul-plan.ts:44-64`), so the two ticket previews disagree.
- Drying is a one-line quote of the moisture dock (`haul-plan.ts:66-74`); there is no "dry first and gain about $X" comparison even though the moisture discount is a published number.
- Elevator negotiation is the shared Market tab (`contract-book.tsx:627-764`), not reachable from the lot; rounds, relationship and expiry are never shown beside the sale.
- (still open) The paid stamp lives in the action dialog (`receipt-celebration.tsx:54-76`); the persisted Settlement receipts board (`market-depth.tsx:856-926`) shows a posted total and a "latest" badge but no per-ticket paid stamp.
- The net and cash-after line sit in the preview panel, not beside Confirm; Confirm in the wizard only opens the sale form (`grain-sale-wizard.tsx:121`).
- (new) The wizard's lot list contains only saleable lots (`grain-sale-wizard.tsx:187-214`), so a too-wet lot is absent rather than listed with its reason and a drying link; the gate banner appears only after a lot is chosen (`grain-sale-wizard.tsx:164-171`).
- (new) Queue cost, freight and handling are now printed in the queue block (`market-depth.tsx:737-752`) but do not feed the sale estimate, which still shows only the engine quote lines (`sale-estimate.ts:45-121`).

## Proposed UX

- **Elevator screen as a place:** buyer name, standing band with its effect in words, today's receiving hours (now available in the projection), a capacity gauge, a queue badge and three links - Sell, Slots, Queue.
- **Week slot calendar:** a table by day and morning/afternoon with capacity, booked, your units, NPC owner shares and a status (Open / Nearly full / Full), plus Book and Cancel with a confirmation naming the day. A list view keeps it keyboard-friendly.
- **Queue board:** your position, an ETA range labelled estimate, the unload window, and `Rebook` when a slot is lost.
- **Sale flow:** lot picker where a too-wet lot stays listed with its reason and a drying link, then channel, then a ticket preview with one row per line and a "why" per row, then net and cash after restated beside Confirm.
- **Drying comparison:** "Dry first: pay $Y, recover about $X of dock - net gain about $Z", labelled estimate, with `Dry this lot`.
- **Negotiation inline:** rounds left, the buyer's last move, relationship and expiry beside the lot, with `Open negotiation room` reusing the shared session card.
- **Settlement:** the ticket stays in the flow with a paid stamp, the net, a record link and `Sell another`; a replay attempt shows the original ticket and says it is already paid.
- **Empty state:** "Nothing ready to sell. Harvest or dry a lot first."

## Data and server needs

- Render the already-projected receiving hours and delivery slots (`protocol.ts:1298-1300`; `observe-views.ts:1947-1971`); no server change is needed for the hours row.
- Project the farm's queue position and an ETA range.
- Project the ranked elevator matrix (or per-buyer net estimates) instead of naming it not published (`haul-plan.ts:131-147`).
- Include freight and queue cost in the sale estimate, or state in the UI why they are excluded from the preview.
- Project a drying comparison: drying cost, moisture dock recovered and the net gain estimate.
- Link a buyer/lot negotiation session into the sale view.
- Keep the bounded, redacted desk slices as they are.

## Accessibility

- The ticket is a real table with labelled rows and a total, readable by a screen reader.
- Moisture and grade are numbers plus words ("18%, too wet").
- Queue position is text plus an ETA range, never a spinner.
- The slot calendar supports keyboard navigation and has a list view.
- Money columns align and use one currency format everywhere.
- Reduced motion removes the truck animation; the queue list remains.
- The flow and calendar are keyboard-complete, the ticket scrolls inside its own region at 360 px without page overflow, and Confirm, Negotiate and Book keep 44 px targets.
- Axe reports no serious/critical violations with the preview open, and the ticket rows' accessible names match their visible labels ("Moisture shrink", not "shrink_pct").

## Player mental model and learnability

- **Prerequisites:** the student knows a harvested lot can be sold and that quality varies.
- **Likely misconception:** the elevator pays the market price. Moisture shrink, dockage, grade and handling all come off the gross, and wet grain is rejected or docked.
- **First success:** sell one dry lot and explain the net from the ticket lines.
- **Teaching order:** the sale flow, the ticket preview, drying, the slot and queue, then negotiation and standing.
- **Safe practice:** the first sale is a spot sale of a dry lot with a simple ticket and no queue.

## Usability risks

- **Bringing a wet lot** - prevention: the preview flags "Too wet" with the rejection rule and a drying comparison; recovery: `Dry` or `See other buyers`.
- **Double-booking or losing a slot** - prevention: the queue board shows the position and the calendar marks contention; recovery: `Rebook`.
- **Replaying a ticket** - prevention: the receipt is stamped paid and stays paid; recovery: the records show the original.
- **Misreading a dock as an error** - prevention: each line has a "why" and the negotiation option is shown if rounds remain; recovery: renegotiate or accept.
- **Reading the queue ETA as a promise** - prevention: the board says "estimated wait" with a range; recovery: the position updates and the net posts only at settlement.
- **Confusing net with gross on the ticket** - prevention: net is the emphasised total and gross is a labelled line above the deductions; recovery: the receipt keeps both lines.

## Emotional experience and pacing

- **Before:** anticipation with a loaded truck.
- **During:** the queue wait, tempered by a legible preview.
- **After:** the satisfaction of a settled ticket with no surprises.
- **Peak and ending:** the settled ticket is the peak and the ending. Remove the feeling that deductions are arbitrary.

## Juice and feedback moments

- **Ticket settles** (level 2 Guided Farm / 1 Manual / 0 AI cockpit): each line fills and the net lands with a paid stamp; reduced motion: final table; sound: none.
- **Queue advances** (level 1): the position number decreases and the ETA range shortens; reduced motion: same; sound: none.
- **Negotiation round** (level 1): the rounds left tick down and the buyer's move appears; reduced motion: same; sound: none.

## Open questions

- Can a student explain shrink and dockage after one ticket, or do they need a worked example?
- Is the queue a meaningful cost or dead time?
- Should the drying gain estimate be shown on every wet lot?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can sell a lot and explain the net from the ticket without reading JSON.
- [ ] Moisture, grade, dockage and handling are visible before the player commits.
- [ ] Operating hours and slot contention are visible, and a slot cannot be double-booked.
- [ ] Standing affects terms and the effect is stated.
- [ ] A ticket cannot be replayed for a second payment.
- [ ] A rejected or docked lot shows a specific reason and a next action.
- [ ] No raw tool name, JSON or lot id appears on the elevator surfaces; ticket rows use words with a "why" on each.
- [ ] Moisture, grade and queue position are numbers plus words, and the ETA is labelled an estimate.
- [ ] The net and cash-after line are beside Confirm, and the settlement ticket is the in-dialog receipt with a paid stamp and "Sell another".
- [ ] A ticket marked paid cannot be re-run, and a test names that behaviour.
- [ ] The ticket table stays readable at 360 px with no page-level horizontal overflow, and axe reports no serious/critical violations.

## Core dependencies (out of scope)

- Handling fees, moisture shrink, grade discounts, dockage, hours, queue draws, slot allocation and negotiation profile math are engine rules; the UX presents them.
- The buyer counterparty is a reputation key with no named person in the catalog; showing buyer staff would require catalog work.
- No home-life dimension exists for the buyer, and none should be designed.
