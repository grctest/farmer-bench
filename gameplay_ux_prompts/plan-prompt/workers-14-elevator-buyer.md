# Elevator buyer - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-14-elevator-buyer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You pull into the elevator with a load, and you know exactly what it is worth before you dump it. Moisture, grade, dockage and handling are all on the ticket, the line is what it is, and your standing with the buyer is something you've earned. No surprises at settlement.

## Goals

- Make a grain sale a transparent ticket: gross, shrink, dockage, grade, handling, freight and net.
- Teach quality: wet grain is rejected or docked, and drying before the sale can pay.
- Make the elevator a real place: operating hours, finite slots, a queue shared with NPC farms.
- Make standing matter for price and terms, and make it earnable.
- Keep the buyer as a counterparty with no invented person or home life.

## Where it appears

- **Guided Farm:** the Elevator screen, the Sell grain flow, the Slot calendar, the Queue board and the Settlement ticket.
- **Manual:** elevator slot, marketing and sale tools in the tool browser with lot, grade and negotiation forms.
- **AI cockpit:** a sale job view with slot booking, queue, grading, negotiation rounds and the final ticket.

## Core loop

1. **Notice.** A lot says "Ready to sell", "Too wet", or "Elevator closes in 3 h".
2. **Choose.** Open the sale flow and pick a lot, a slot and a channel.
3. **Check.** The ticket preview shows moisture disposition, grade, dockage, shrink, handling and net.
4. **Confirm.** Book the slot and deliver. The queue board tracks position.
5. **Settle.** The ticket posts payment, and the records show the receipt and the net.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Book a slot | Elevator screen → Slots | day, time, load | Slot reserved or queued |
| Sell grain | Lot card → Sell, or Elevator → Sell | lot, quantity, channel | Preview and then a settlement ticket |
| Dry a lot | Lot card → Dry | target moisture | Lot becomes sellable at a cost |
| Negotiate | Sale flow → Negotiate | counter | A round is used and terms respond |
| Read the ticket | Records → Settlement tickets | ticket | Full itemized settlement |
| Check standing | Elevator screen → Buyer | none | Standing band and what it changes |
| Rebook a lost slot | Queue board → Rebook | new slot | Queue position resets |
| Pick a lot | Sell grain → Lot | lot from the named list with grade and moisture | "Too wet" lots stay listed with the reason and a drying link |

## Screens and panels

- **Elevator screen:** buyer name, standing band, operating hours, today's capacity, and quick links to Sell, Slots and Queue.
- **Slot calendar:** a week view of finite slots with availability, your bookings and contention from NPC farms.
- **Queue board:** your position, estimated wait, and the unload window.
- **Sale preview:** a ticket-shaped panel with each line: gross, moisture shrink, dockage, grade discount, handling, freight, net. A "why" tooltip explains each line.
- **Settlement ticket:** the final receipt with a paid or receivable stamp.
- **Negotiation panel:** rounds left, buyer's move, relationship bar, expiry.
- **Empty state:** "Nothing ready to sell. Harvest or dry a lot first."

## Feedback and consequences

- **Before commitment:** every deduction as a line with its reason, plus "if you dry first, you'd gain about $X".
- **Warnings:** "Moisture too high: the elevator will reject this lot." "Out of operating hours." "This slot is contested; your standing puts you third."
- **After commitment:** the queue updates, then the ticket posts. The journal records the net and the buyer's standing change.
- A replayed ticket is impossible: the receipt shows "paid" once and stays paid.
- **The deal, visible before commitment:** the preview already itemises the ticket; restate the net and the cash-after line beside Confirm, not only at the top of the panel.
- **In-dialog receipt:** the settlement ticket is the receipt stage - it stays in the flow with the paid stamp, the net and "Sell another", rather than closing back to the elevator screen.

## Progression and unlocks

- **First harvest:** basic spot sale with a simple ticket.
- **After the first wet lot:** drying and moisture disposition.
- **After the first queue:** slots and the queue board.
- **After the first negotiation:** the rounds panel and standing effects.
- **Later:** multiple buyers, contracts, and comparing net across outlets.

## Failure and recovery

- **Wet lot:** "Too wet to accept. Dry it, or try a buyer that takes wet grain at a dock." Buttons: Dry, See other buyers.
- **Out of hours:** "The elevator is closed. Next window is tomorrow at 7." Button: Book tomorrow.
- **Lost or double-booked slot:** "That slot was taken." Button: Choose another.
- **Excessive dock:** the ticket explains each deduction and offers "renegotiate" if rounds remain.
- **Replayed ticket:** blocked with "This ticket is already paid" and the receipt shown.
- **Low standing:** "Terms are worse at this standing." Shows what would improve it.

## Workers and automation

- Hauling to the elevator can be assigned to a logistics driver or a contractor; the sale flow links to the haul run rather than duplicating it.
- No automation sells grain without confirmation. The player can set a price target and receive an alert.
- AI mode shows the sale decision, the negotiation, and the final net.

## Accessibility and comfort

- The ticket is a real table with labelled rows and a total, readable by screen readers.
- Moisture and grade are shown as numbers plus words ("18%, too wet").
- Queue position is text plus an ETA range.
- Slot calendar supports keyboard navigation and has a list view.
- Money columns align and use the same currency format everywhere.
- Reduced motion removes the truck animation; the queue list remains.
- The sale flow and slot calendar are keyboard-complete, the ticket table scrolls inside its own region at 360 px without page-level horizontal overflow, and Confirm, Negotiate and Book keep 44 px targets.
- Axe reports no serious or critical violations with the sale preview open, and the ticket rows' accessible names match their visible labels ("Moisture shrink", not "shrink_pct").

## Player mental model and learnability

- **Prerequisites:** the student knows a harvested lot can be sold and that quality varies.
- **Likely misconception:** the elevator pays the market price. Moisture shrink, dockage, grade and handling all come off the gross, and wet grain is rejected or docked.
- **First success:** sell one dry lot and explain the net from the ticket lines.
- **Teaching order:** the sale flow, the ticket preview, drying, the slot and queue, then negotiation and standing.
- **Safe practice:** the first sale is a spot sale of a dry lot with a simple ticket and no queue.

## Usability risks

- **Bringing a wet lot** - prevention: the preview flags "Too wet" with the rejection rule and a drying comparison; recovery: `Dry` or `See other buyers`.
- **Double-booking or losing a slot** - prevention: the queue board shows the position and the slot calendar marks contention; recovery: `Rebook`.
- **Replaying a ticket** - prevention: the receipt is stamped paid and stays paid; recovery: the records show the original.
- **Misreading a dock as an error** - prevention: each line has a "why" tooltip and the negotiation option is shown if rounds remain; recovery: renegotiate or accept.
- **Reading the queue ETA as a promise** - prevention: the board says "estimated wait" with a range; recovery: the position updates and the ticket posts when unloaded, so the net is never guessed before settlement.
- **Confusing the net with the gross on the ticket** - prevention: the net is the emphasised total and the gross is a labelled line above the deductions; recovery: the receipt keeps both lines.

## Emotional experience and pacing

- **Before:** anticipation with a loaded truck.
- **During:** the queue wait, tempered by a legible preview.
- **After:** the satisfaction of a settled ticket with no surprises.
- **Peak and ending:** the settled ticket is the peak and the ending. Remove the feeling that deductions are arbitrary.

## Juice and feedback moments

- **Ticket settles** (level 2): each line fills and the net lands with a paid stamp; reduced motion: final table; sound: none.
- **Queue advances** (level 1): the position number decreases and the ETA range shortens; reduced motion: same; sound: none.
- **Negotiation round** (level 1): the rounds left tick down and the buyer's move appears; reduced motion: same; sound: none.

## Open questions

- Can a student explain shrink and dockage after one ticket, or do they need a worked example?
- Is the queue a meaningful cost or dead time?
- Should the drying gain estimate be shown on every wet lot?

## Acceptance criteria

- [ ] A student can sell a lot and explain the net from the ticket without reading JSON.
- [ ] Moisture, grade, dockage and handling are visible before the player commits.
- [ ] Operating hours and slot contention are visible, and a slot cannot be double-booked.
- [ ] Standing affects terms and the effect is stated.
- [ ] A ticket cannot be replayed for a second payment.
- [ ] A rejected or docked lot shows a specific reason and a next action.
- [ ] No raw tool name, JSON or lot id appears on the elevator surfaces; the ticket rows use words ("Moisture shrink", "Handling") with a "why" on each.
- [ ] Moisture, grade and queue position are numbers plus words, and the ETA is labelled an estimate.
- [ ] The net and cash-after line are beside Confirm, and the settlement ticket is the in-dialog receipt with a paid stamp and "Sell another".
- [ ] A ticket marked paid cannot be re-run, and a test names that behaviour.
- [ ] The ticket table stays readable at 360 px with no page-level horizontal overflow, and axe reports no serious/critical violations.

## Core dependencies (out of scope)

- Handling fees, moisture shrink, grade discounts, dockage, hours, queue draws, slot allocation and negotiation profile math are engine rules. The UX presents them.
- The buyer counterparty is a reputation key with no named person in the catalog; showing a buyer staff identity would require catalog work.
- No home-life dimension exists for the buyer, and none should be designed.
