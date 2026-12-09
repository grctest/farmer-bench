# Delivery enforcement - gameplay UX prompt

> Adapted from `prompts/sales-prompts/32-delivery-enforcement-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Never be surprised by the fine print again: when a market run requires delivery, the game says so up front, walks you through booking and hauling, and pays you at the scale house - not before.

## Goals

- Make the delivery policy explicit: a run or buyer either requires delivery or settles a spot sale directly, and the player always knows which.
- When delivery is required, make the path obvious: book, haul, settle. Pay only at the delivered ticket.
- When delivery is not required, say so plainly so an instant sale is understood, not suspicious.
- Reject a settlement attempt without a booking with an error that names the next action.
- Keep the policy consistent across the market screen, the sale preview, the receipt and the journal.

## Where it appears

- **Guided Farm:** Market header with a policy chip ("Delivery required" / "Instant settlement"); the sale dialog; the delivery checklist card; the receipt.
- **Manual:** the spot sale form with the delivery policy field, the booking form and the settlement ticket.
- **AI cockpit:** the model's sale attempt, the rejection if it skipped delivery, and the settlement after hauling.

## Core loop

1. **Notice** the delivery policy chip on the market and in the sale dialog.
2. **Choose** a lot; if delivery is required, the dialog switches to a three-step checklist.
3. **Confirm** a booking with a window, then haul the load, then settle.
4. **See** cash post only at the ticket, with the booking and haul linked in the receipt.
5. **Learn** the difference between the instant and delivery paths, side by side.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read policy | Market header chip | - | Explains delivery-required or instant settlement |
| Sell spot | Market > lot > Sell | Lot, quantity | Instant path settles at the offer, or opens the delivery checklist |
| Book delivery | Sale dialog > Book | Day, destination | Creates the required booking |
| Haul load | Checklist > Haul | Truck | Moves grain to the buyer |
| Settle ticket | Checklist > Settle | Ticket | Posts cash or receivable |

## Screens and panels

- **Policy chip:** a lock-truck icon with text, and a tooltip explaining who set the policy.
- **Sale dialog:** a two-column compare ("This run: delivery required" versus "Direct spot: instant") so the difference is teachable.
- **Delivery checklist:** three rows - Booked, Hauled, Settled - with states and the enabling action on each.
- **Receipt:** shows the path taken ("Delivered: booking #12, ticket #34") and the posted amount.
- **Empty state:** "No lots ready to sell."

## Feedback and consequences

- **Before commitment:** the policy, the expected settlement day and the freight if delivery is required.
- **After commitment:** checklist progress, queue status, ticket and cash posting.
- **Warnings:** "This buyer requires delivery - nothing is paid at the offer", "Your load is booked but not hauled".
- **Rejection copy:** "This sale requires delivery. Book a haul first." with a "Book now" button.

## Progression and unlocks

- **New player:** the first sale is instant, and the policy chip says why.
- **Mid game:** the first delivery-required buyer appears with a guided checklist.
- **Later:** mixed markets where the player chooses between instant lower price and delivered better price.

## Failure and recovery

- "This sale requires delivery and no booking exists." -> "Book delivery" pre-filled with the lot.
- "The booking exists but the load is not hauled." -> "Haul now".
- "The delivery window expired." -> "Rebook" with the standing consequence.
- If the run uses instant settlement, the receipt says "Instant settlement - no delivery was required" so the player is never left wondering.

## Workers and automation

- The haul is a chore; the checklist shows the required driver and truck.
- Automation can complete the booking and haul steps, but the player sees each step tick.
- In AI mode the cockpit highlights when the model tried to settle early and what it did next.

## Accessibility and comfort

- Keyboard path: Market > lot > Sell > checklist rows.
- Policy is text + icon, not color alone; checklist states are words ("Not booked").
- Money and quantities carry units.
- The compare panel is readable as a list as well as columns.
- Reduced motion disables the truck path animation.

## Player mental model and learnability

- **Prerequisites:** the student has sold once and knows a sale can post cash immediately.
- **Likely misconception:** every sale pays at the offer. Some runs require delivery: book, haul, settle, and cash posts only at the ticket.
- **First success:** read the policy chip, complete a delivery-required sale through the three-row checklist, and collect cash at the ticket.
- **Teaching order:** policy chip, instant versus delivery compare, the checklist, rejection copy and the "Book now" fix.
- **Safe practice:** the first sale is instant; the first delivery-required buyer arrives with a guided checklist.

## Usability risks

- **Expecting cash at the offer on a delivery run** - prevention: "This buyer requires delivery - nothing is paid at the offer" in the dialog; recovery: the rejection names "Book a haul first" with a button.
- **Booking but not hauling** - prevention: the checklist shows Hauled as not done with its enabling action; recovery: "Haul now" from the checklist row.
- **Assuming an instant sale was a bug because no truck moved** - prevention: the receipt says "Instant settlement - no delivery was required"; recovery: the compare panel shows both paths side by side.
- **Missing an expired window** - prevention: the window date on the booking row; recovery: "Rebook" with the standing consequence stated.

## Emotional experience and pacing

- **Before:** mild uncertainty about fine print.
- **During:** a clear three-step rhythm with visible progress.
- **After:** trust - the policy was stated and honored.
- **Peak and ending:** the final Settle row ticking is the peak; the receipt showing the path taken is the ending. Remove surprise: the policy is never discovered after the fact.

## Juice and feedback moments

- **Policy chip** (level 1): the lock-truck chip toggles with its tooltip; reduced motion: same; sound: none.
- **Checklist row ticks** (level 2): Booked, then Hauled, then Settled each enable and tick; reduced motion: instant ticks; sound: a soft check, opt-in.
- **Receipt path line** (level 1): the receipt lists "Delivered: booking #12, ticket #34"; reduced motion: same; sound: none.
- **Rejection** (level 1): the error card appears with the enabling button, not a bare toast; reduced motion: same; sound: none.

## Open questions

- Do students understand the difference between instant and delivered prices without a worked comparison?
- Should the first delivery-required buyer be optional or mandatory in the tutorial?
- Is the three-row checklist enough, or does the haul step need its own screen?

## Acceptance criteria

- [ ] The delivery policy is visible before the player starts a sale.
- [ ] A delivery-required sale cannot post cash until booking and haul are complete.
- [ ] The rejection for a missing booking names the enabling action and links to it.
- [ ] An instant-settlement run clearly says no delivery was required.
- [ ] The receipt shows which path was taken and links the booking and ticket.
- [ ] The delivery checklist reflects the real state of the sale.
- [ ] The player can compare instant versus delivered outcomes for the same lot.
- [ ] The result appears in the journal and inbox and can be inspected.

## Core dependencies (out of scope)

- Whether a run or buyer requires delivery is a run-level engine setting; the UI can only display it.
- Freight, queue and ticket math belong to the elevator and logistics systems.
