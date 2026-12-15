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

- Checklist controls are specific: the booking uses a day picker limited to open windows and a destination picker, the haul uses a truck picker with the driver shown, and the quantity is bounded to the lot; each row's enabling action is a labelled button, not a link hidden in text.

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
- **In-dialog receipt:** settling ends on a receipt stage inside the sale dialog - path taken ("Delivered: booking #12, ticket #34" or "Instant settlement"), posted amount, cash or receivable - with "Sell another lot"; the checklist's final row ticks into it rather than closing the dialog.
- **Deal visible before commitment:** the sale dialog states the policy, the expected settlement day, the freight if delivery is required, and the net at the offer versus the delivered net, before the player chooses.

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
- Keyboard path is complete: checklist rows are focusable in order, each enabling action is reachable with Enter, and Escape closes the sale dialog returning focus to the lot.
- At 360 px the two-column compare stacks into "This run" then "Direct spot" lists, the checklist rows keep their state words and actions on one wrapping line, and no horizontal overflow appears.
- Axe is clean (no serious/critical) on the sale dialog and checklist; the policy chip's accessible name is its full text plus the tooltip's who-set-it explanation.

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
- **A checklist row disabled with an invisible reason** - prevention: a row that cannot advance (no truck free, window full) says why under its action; recovery: the action links to the truck panel or the alternative windows.
- **A pending amount read as settled** - prevention: until Settle posts, the amount is labelled "pending at ticket", never shown as cash; recovery: the receipt shows the posted amount and where it landed.
- **A rejection shown as a bare toast** - prevention: the rejection is an in-dialog card that names the enabling action; recovery: "Book now" is prefilled with the lot.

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
- [ ] No raw booking id, ticket id or tool name appears on the checklist; references appear only in the receipt's path line.
- [ ] Quantities are bounded to the lot and windows are limited to open days; the freight and settlement day are stated before commitment.
- [ ] The policy, the freight and the two nets are readable before the player chooses between the instant and delivered paths.
- [ ] Settling ends on an in-dialog receipt naming the path taken, and a test names the enforcement: a delivery-required sale posts no cash before booking and haul.
- [ ] The sale dialog is axe-clean, has no horizontal overflow at 360 px, and the checklist states are words, not colours.

## Core dependencies (out of scope)

- Whether a run or buyer requires delivery is a run-level engine setting; the UI can only display it.
- Freight, queue and ticket math belong to the elevator and logistics systems.
