# Custom grain hauling - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-03-custom-hauling.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I can hire a crew to help with the haul, but the grain still has to actually leave the bin." The player feels the distinction between buying capacity and making a delivery, and learns to use the right tool for each job.

## Goals

- Be radically honest: the hauling hire records crew-days and posts an expense; it does not move grain, change bin stock or create a receivable. Actual delivery happens through the elevator delivery path.
- Let the player discover the service, read the quote (700¢/acre base, peak week 31, capped at 1,750¢/acre), scan nine weeks and book a field in phase M/A/E.
- Prevent the most damaging misunderstanding in the whole contractor set: paying for a haul crew and believing the grain was delivered.
- Show capacity, reputation, locked cost and the 25% cancellation penalty without pretending the hire is a delivery.
- Guide the player from "I need grain moved" to the real delivery flow first, and present the crew hire as an optional capacity decision.

## Where it appears

- **Guided Farm:** a "Grain to move" card that leads with Elevator Delivery; a secondary "Hire a haul crew" explainer with the recorded-only badge; a post-booking note pointing to delivery.
- **Manual:** Market → Contractors → Custom haul; Elevator screen → Deliver grain; My Bookings with a "Recorded only" chip; More Tools index for contractor market and hire contractor.
- **AI cockpit:** the model's haul booking, the separate delivery call, and any confusion between them made visible in the timeline.

## Core loop

1. The player has harvested grain in a bin and wants it at an elevator.
2. They open the Grain task and see the primary path: Deliver grain (choose elevator, quantity, truck, receiving window).
3. They may optionally open the haul crew market to hire extra crew capacity; the dialog states that it moves no grain.
4. They book the crew, see the locked cost and the "Recorded only" chip, and receive a pointer back to delivery.
5. They run the delivery, which moves grain, posts freight and receivables, and can be reconciled against the crew cost.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Deliver grain | Elevator → Deliver | Elevator, commodity, quantity, truck | Grain moved; freight/receivable posted; bin updated |
| View haul quotes | Contractor Market | Service | 8-week quotes, booked share, peak week |
| Book haul crew | Hire form | Field, acres, week, offer | Expense and crew-day booking only |
| View booking | My Bookings | None | "Recorded only" chip, week, field, cost, status |
| Cancel booking | My Bookings | Confirmation | 25% penalty; −3 standing; capacity released |
| Honour booking | Week end | None | +2 standing; booking closed |
| Reconcile | Settlement card | None | Crew cost beside actual delivery revenue |

- The delivery and hire forms are visibly different pickers: delivery takes elevator, commodity, quantity (bounded by bin stock, in the grain's unit), truck and receiving window; the hire takes field, acres prefilled, week from the calendar and an offer at or above the quote in ¢/acre - neither accepts a typed id, and the hire confirm is labelled "Book crew (records cost only)".

## Screens and panels

- **Recorded-only banner:** a persistent, plain-language note on the haul service card and every booking screen: "Hiring a haul crew books capacity and records a cost. It does not move grain. Use Deliver grain for that."
- **Grain task:** the primary delivery form with commodity, quantity, elevator, truck, receiving window and freight preview.
- **Contractor market card:** haul service with base rate, peak week, pool size, quote range and the recorded-only badge.
- **Quote chart and capacity calendar:** week 31 marked; booked share and remaining crew-days.
- **Booking dialog:** field, acres, crew-days, quote, minimum offer, total, cancellation penalty and the recorded-only reminder next to the confirm button.
- **My Bookings table:** a distinct "Recorded only" chip and no delivery status.
- **Settlement/reconciliation card:** crew cost, actual grain delivered by the separate path, freight and net.

## Feedback and consequences

- **Before booking:** the total cost, the penalty, the capacity, and the recorded-only sentence in the confirm area, not only in a help link.
- **After booking:** a journal line "Hired haul crew: cost. No grain moved." and a chip in My Bookings. Bin stock is unchanged and the UI shows that explicitly.
- **After delivery:** bin stock falls, freight/receivable posts, and the delivery receipt names the tonnes and buyer. It never credits the haul booking.
- If a player books a crew and then tries to sell grain expecting the crew to carry it, the sale flow still requires the delivery step and says so.
- If a grain-moving action is ever labelled recorded-only, the UI must surface the inconsistency rather than hide it; every action that moves grain shows the delivery gates.
- **In-dialog receipt:** booking a crew ends with a receipt whose first line reads "Cost posted, no grain moved" and shows the week, crew-days, locked cost and penalty; delivery ends with a separate receipt naming tonnes, elevator, freight and receivable - the two receipts never share a title or a status.
- **Deal visible before commitment:** the hire dialog restates beside the confirm button "This books a crew. Grain stays in the bin until you deliver.", and the delivery preview shows bin stock before → after, freight and the expected receivable.

## Progression and unlocks

- Appears after the first harvest when grain is in storage. The first lesson is the delivery path; the crew market is introduced as an optional capacity tool with a clear warning.
- Later the player can compare the crew cost with truck ownership and delivery timing.

## Failure and recovery

- **No grain in bin:** delivery is disabled with "Nothing to deliver"; the crew hire is still possible but the UI warns that it will not create grain.
- **Peak week exhausted:** next available week and a book-early tip.
- **Below quote:** minimum offer shown.
- **Wrong phase or field:** explained in the picker.
- **External labour disallowed:** booking disabled with the rule.
- **Cancellation:** penalty and standing loss previewed and confirmed.
- **Phantom delivery prevention:** a cancelled recorded-only hire never creates a receivable or inventory change; the UI checks and reports "no delivery was created".
- Every failure is non-destructive.

## Workers and automation

- The hired crew is a capacity input; the crew panel shows the booking separately from the delivery truck and elevator work.
- Batch staging can book several fields in one round with per-field totals.
- The AI cockpit highlights the model's haul booking and its delivery call as two distinct actions, and flags any model text that conflates them.

## Accessibility and comfort

- The recorded-only badge is text plus icon, never colour alone, and is repeated at the confirm button.
- Delivery and hire screens have distinct headings and task names so they cannot be confused by screen-reader navigation.
- Charts have data tables; prices carry units and tabular figures.
- Dialogs manage focus and inline errors.
- Reduced motion removes transitions.
- At 360 px the recorded-only banner, hire form and delivery form stack with no horizontal overflow; the two confirms stay 44 px targets with distinct accessible names ("Book haul crew - records cost only" versus "Deliver grain to elevator"), and axe reports no serious or critical violations with each dialog open.
- Names match visible content: the "Recorded only" chip is announced as "Records a cost; does not move grain", matching the banner.

## Player mental model and learnability

- **Prerequisites:** the student has harvested grain in a bin and knows an elevator can take a delivery.
- **Likely misconception:** "hiring a haul crew moves my grain." The recorded-only banner says the opposite in plain words: it books capacity and records a cost, and Deliver grain moves the grain.
- **First success:** run a delivery first - choose elevator, quantity and truck - and watch bin stock fall while the receivable posts.
- **Teaching order:** the delivery path, then the crew hire as an optional capacity tool, then reconciliation of the two costs.
- **Safe practice:** the hire dialog is clearly optional and the delivery form is non-destructive until confirmed, so the student can compare both paths before spending.

## Usability risks

- **Paying a haul crew and assuming the grain left the bin** - prevention: the recorded-only sentence sits at the confirm button, not only in a help link; recovery: after booking, the journal line reads "Hired haul crew: cost. No grain moved." and the delivery task stays open.
- **Trying to sell grain through the crew booking** - prevention: the sale flow always routes through the delivery step; recovery: the UI explains that the crew cannot carry grain and links to delivery.
- **Reading the "Recorded only" chip as a delivery status** - prevention: My Bookings shows the chip and no delivery column; recovery: the reconciliation card matches crew cost to real freight.
- **Cancelling a crew and expecting a phantom delivery** - prevention: the cancel receipt states that no delivery exists; recovery: the UI reports "no delivery was created" after cancellation.
- **The hire cost reads as freight already paid** - prevention: the journal line and receipt say "No grain moved" and the delivery preview shows freight separately; recovery: the reconciliation card matches crew cost against the actual freight and revenue.
- **A missing bin quantity reads as zero and delivery disables silently** - prevention: the delivery form shows "Nothing to deliver" with the bin's actual stock, and the hire form warns that hiring creates no grain; recovery: it links to the bin inventory or the crew market.

## Emotional experience and pacing

- **Before:** pressure - the bin is filling and trucking is missing.
- **During:** clarity while the split between capacity and delivery stays visible at every step.
- **After:** understanding when the freight reconciliation shows crew cost beside actual freight and revenue.
- **Peak and ending:** the truck leaving the bin with the log line is the peak; the season freight table is the ending. Remove the false comfort of "I paid, so it moved."

## Juice and feedback moments

- **Recorded-only banner** (level 1): the banner repeats at the confirm button and the chip appears in My Bookings; reduced motion: same; sound: none.
- **Delivery** (level 2): the bin level drops and the load log lines appear, with freight and receivable posted; reduced motion: text log only; sound: tailgate clunk, opt-in.
- **Crew booking confirmed** (level 2): the contract card shows week, crew-days and "Grain not moved yet"; reduced motion: static card; sound: none.
- **Freight reconciliation** (level 1): the net line settles beside hire cost and revenue; reduced motion: same; sound: none.

## Open questions

- Do students need the recorded-only banner on every screen, or does the confirm-button copy carry it?
- Is the hauling crew worth hiring at all if it only costs money and standing, and should the card say what capacity it actually adds?
- Should the delivery form pre-fill from the most recent crew booking to reduce the double-entry?

## Acceptance criteria

- [ ] A student can explain the difference between hiring a haul crew and delivering grain.
- [ ] The recorded-only warning appears on the service card and at confirmation.
- [ ] A haul booking posts cost and crew-days but changes no bin stock, inventory or receivable.
- [ ] Delivery is a separate, complete flow that moves grain and posts freight.
- [ ] The reconciliation shows crew cost beside real delivery revenue.
- [ ] Quote, total and cancellation penalty are previewed.
- [ ] No UI copy or badge implies a haul booking delivered grain.
- [ ] A cancelled booking leaves no phantom delivery.
- [ ] Delivery and hire are separate forms with distinct pickers; hire acres and offer are bounded, and delivery quantity is bounded by bin stock with units.
- [ ] Each ends in its own receipt: the hire says "no grain moved", the delivery itemises tonnes, freight and receivable.
- [ ] The recorded-only warning repeats at the hire confirm and in the chip's accessible name.
- [ ] A cancelled hire receipt states that no delivery exists, and bin stock and inventory are unchanged.
- [ ] At 360 px both dialogs do not overflow, and axe is clean with each open.

## Core dependencies (out of scope)

- Whether a haul crew hire has any gameplay effect beyond cost and standing is a core design question; the UI must not invent an effect.
- The real elevator delivery, freight and receivable settlement are core-owned; the UI presents them as the separate path they are.
