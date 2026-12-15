# Custom trucking - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-06-custom-trucking.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Harvest is piling up and you don't own a truck. You hire a trucking crew to cover the haul - and then you actually schedule the delivery, load the grain, and get it to the elevator. The crew is a cost and a reservation; the grain moves only when you run the real delivery.

## Goals

- Let the player hire trucking capacity without ever implying that paying a crew moved grain.
- Make the split between "book a crew" and "make a delivery" obvious at every step.
- Teach freight planning: post-harvest demand peaks, quotes move with booked share, and grain needs a buyer and a receiving window.
- Keep driver rules honest: CDL or farm exemption, axle limits and load weight belong to the real delivery, not the booking.
- Make the expense reconcilable against real freight and receivables.

## Where it appears

- **Guided Farm:** Contractor Board "Custom trucking"; plan-queue card with a "Next: schedule delivery" step; grain-bin card with a "Move grain" verb; freight reconciliation panel after delivery.
- **Manual:** Machinery -> Hire contractor (service: trucking); quotes and shared-market capacity; elevator/haul tools; delivery form with driver-rule badges; ledger freight lines.
- **AI cockpit:** the trace shows the agent distinguishing the hire from the delivery, booking crew-days, then invoking the real haul path under the right driver rules. A decision line reads "booked crew (cost only)" versus "scheduled elevator delivery".

## Core loop

1. **Notice** - a bin is filling and the field card warns that storage is tight.
2. **Choose the path** - compare an owned truck and operator, the elevator delivery path, and a hired trucking crew.
3. **Book** - if hiring, pick a week from the quote strip, confirm crew-days and locked cost, and see the contract card.
4. **Deliver** - schedule the real haul to a buyer, respecting driver rules and axle limits; watch the truck move the grain.
5. **Reconcile** - compare the crew cost with the freight and receivable actually posted, and decide whether to keep hiring or buy capacity next season.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect bins | Grain card | - | Stock, moisture, storage left |
| Open trucking crew | Contractor Board | - | Quotes and capacity |
| Compare weeks | Quote strip | Week | Rate, booked share, crew-days left |
| Book crew | "Book this week" | Field, acres, week, offer | Reserves crew-days; posts locked cost |
| View contract | Plan queue | - | Status and "does not move grain" reminder |
| Schedule delivery | Bin card / contract card | Buyer, bin, tonnes, date | Opens the real haul path |
| Check driver rules | Delivery form | Load, distance | CDL or farm-exemption badge, axle warning |
| Deliver | Delivery form | Confirm | Grain leaves the bin; freight and receivable post |
| Cancel crew | Contract card | Confirmation | 25% penalty, -3 standing, crew-days released |
| Reconcile freight | Freight panel | Season | Hire cost vs real freight vs revenue |
| Plan a delivery | Delivery planner | Tonnes: bounded to bin stock and the axle-safe load, defaulted to the largest legal load; buyer picker by name and window; "Who moves it?": Hired crew / Owned truck / Elevator | Axle bar, freight estimate and driver-rule badge update live; an over-limit load is clamped with the reason shown, and an unavailable segment is listed disabled with its reason |

## Screens and panels

- **Trucking board card:** "Custom trucking", promise "Books a hauling crew - the delivery is separate", price range ("$9-$22.50/acre by demand"), next available week, capacity pill.
- **Booking wizard:** Field -> Week -> Review. Review repeats the split ("This is a crew reservation, not a delivery") and shows total and penalty.
- **Delivery planner:** buyer, bin, tonnes, distance, driver-rule badge, axle-limit warning, expected freight and receiving window. A "Who moves it?" segment shows Hired crew / Owned truck / Elevator.
- **Contract card:** "Crew booked for Week 31 - 4 crew-days - $X. Grain not moved yet. Next: schedule delivery."
- **Freight reconciliation:** a season table of crew hire cost, actual freight, elevator fees, receivables, and a net line - so a student can see the economics.
- **Driver-rules explainer:** a small card on CDL versus the farm exemption and axle limits, written for students, with the current load's status.

## Feedback and consequences

- **Before booking:** quote, total, crew-days, week, and a banner: "This books crew and cost. It does not move grain, waive driver rules or raise axle limits."
- **After booking:** a journal line and a next-step chip that deep-links to the delivery planner.
- **After delivery:** the bin drops, the truck animation (or a text log) shows the load, freight is posted, and the receivable appears.
- **Never:** a booked crew creating inventory movement or a delivery receivable on its own.
- If the real delivery is blocked (no CDL/exemption, over axle, no buyer window), the error names the rule and the fix, and the crew booking remains visible.
- **In-dialog receipt:** booking and delivery get separate receipts - booking: week, crew-days, locked cost, "grain not moved"; delivery: tonnes hauled, freight posted, receivable, bin after - each stays until dismissed, and the reconciliation panel links the pair.
- The delivery planner shows the deal before Confirm as one block (tonnes x freight rate, distance, driver rule, receivable, bin after), so no cost is discovered only after the truck leaves.

## Progression and unlocks

- Unlocks when the first bin nears capacity, or after the "Selling grain" tutorial.
- First task: book a crew and complete one delivery end to end.
- Later layers: comparing hired versus owned trucking, batching deliveries, and planning around post-harvest peak pricing.
- The UI grows from a single contract to a season freight ledger, never from one hidden tool to another.

## Failure and recovery

- **Grain doesn't exist yet:** "Nothing to haul yet. Book closer to harvest or wait for the bin to fill."
- **Peak week full:** next available week with a jump.
- **Wrong phase / external labour off:** specific copy and the next valid action.
- **Driver-rule block:** "This load needs a CDL driver or must stay within the farm exemption. Distance: X km." with options (split the load, use the elevator, hire a qualified driver).
- **Axle overload:** shows the limit, current load and a "reduce load" suggestion.
- **Cancellation:** penalty and standing preview, then a receipt.
- **No phantom delivery:** cancelling never leaves a receivable, and a failed delivery never pays.

## Workers and automation

- The hired truck crew stands in for an owned truck and operator; the UI shows the crew-days and does not double-count your own workers.
- The plan queue can chain "book crew -> schedule delivery -> reconcile" as a single turn with a dry-run preview.
- Suggestions: "Bin 2 has 4,000 bu and a buyer window opens Tuesday - book a crew?"
- In AI mode the agent may select the crew or the owned path; the cockpit shows the comparison and the chosen driver rule.

## Accessibility and comfort

- The hired/owned/elevator split uses text labels plus icons, not colour alone.
- Axle and driver-rule warnings are inline, with a summary announced at the top of the form.
- The freight table has captions, keyboard sorting and a text summary.
- Money in dollars with cents; tonnes and bushels labelled with units.
- Reduced motion stops the truck animation; the delivery log carries the same information.
- The "next step" chip is reachable by keyboard and focus returns after dialogs close.
- At 360 px the freight reconciliation table stacks into labelled rows with no horizontal overflow, and the "Who moves it?" segment keeps 44 px targets.
- Axe is clean for serious/critical; the axle warning is part of the field's accessible description, not a hover-only title, and the Deliver button's name matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student has grain in a bin and has seen the elevator delivery path, or can learn it from the delivery planner.
- **Likely misconception:** "a trucking crew delivers my grain." The banner and the wizard repeat that the crew is a reservation; the delivery planner moves the grain.
- **First success:** book a crew for a week, then complete one elevator delivery end to end and see the bin drop and freight post.
- **Teaching order:** the delivery path, the crew as capacity, driver rules, then reconciling the two costs.
- **Safe practice:** the plan queue preview chains booking, delivery and reconciliation without committing any of them.

## Usability risks

- **Confusing the crew hire with a delivery** - prevention: the review step repeats "This is a crew reservation, not a delivery" and the contract card says "Grain not moved yet"; recovery: a next-step chip deep-links to the delivery planner.
- **Ignoring driver and axle rules** - prevention: the delivery form shows the CDL or farm-exemption badge and an axle warning inline; recovery: a blocked delivery names the rule and offers splitting the load, the elevator or a qualified driver.
- **Expecting a receivable from the crew booking** - prevention: My Bookings has no delivery status and the journal line says no grain moved; recovery: the freight reconciliation matches crew cost with actual freight.
- **Losing a crew booking when delivery fails** - prevention: the booking stays visible beside the delivery error; recovery: the player can retry delivery or cancel the crew with the penalty preview.
- **An estimated freight read as settled** - prevention: freight and receivable carry an "(estimate)" label until the delivery posts; recovery: the receipt shows the settled values and the difference.
- **A disabled Deliver with no visible reason** - prevention: the button is disabled only with the blocking rule named beside it ("needs a CDL driver or a shorter haul"); recovery: the alternatives (split the load, use the elevator, hire a qualified driver) stay one action away.

## Emotional experience and pacing

- **Before:** pressure from a bin nearing capacity.
- **During:** planning focus while choosing between owned truck, delivery path and hired crew.
- **After:** clarity at reconciliation - the double spend is understandable, not mysterious.
- **Peak and ending:** the loaded truck leaving the bin is the peak; the season freight table is the ending. Remove the illusion that paying a crew equals a delivery.

## Juice and feedback moments

- **Split banner at booking** (level 1): the confirm area repeats the crew-not-delivery sentence; reduced motion: same; sound: none.
- **Crew booked** (level 2): the contract card shows week, crew-days and the next-step chip; reduced motion: static card; sound: none.
- **Delivery** (level 2): the bin level falls, the truck or log line moves the load and the receivable appears; reduced motion: text log only; sound: diesel rumble, opt-in.
- **Freight reconciliation** (level 1): rows settle for hire cost, freight and net; reduced motion: same; sound: none.

## Open questions

- Is the crew hire ever worth it if it only records cost, or does capacity need a visible effect first?
- Do students read the driver-rule badges before submitting, or only after a block?
- Should the delivery planner open automatically after a crew booking?

## Acceptance criteria

- [ ] A student can book a trucking crew and then complete a delivery without confusing the two.
- [ ] The UI states before booking that the crew does not move grain or waive driver rules.
- [ ] A delivery changes bin stock and posts freight/receivable exactly once.
- [ ] A blocked delivery explains the driver/axle rule and offers a valid next action.
- [ ] The journal links the crew cost to the later freight so the double spend is understandable.
- [ ] Cancelling shows penalty and standing, then leaves no phantom delivery.
- [ ] The trucking crew is visibly distinct from the elevator delivery path and from other hauling services.
- [ ] Booking and delivery each end in their own in-dialog receipt, and the two are linked so the double spend reconciles.
- [ ] Tonnes are bounded to bin stock and the axle limit, default to the largest legal load, and an over-limit entry is clamped with a visible reason.
- [ ] Every freight and receivable figure is labelled an estimate until it settles; a missing figure reads "not published", never 0.
- [ ] At 360 px no surface overflows horizontally, the segment control meets 44 px, and the planner is keyboard-complete with Escape and focus return.
- [ ] Axe is clean for serious/critical and a test fails if a crew booking ever moves grain or creates a receivable.

## Core dependencies (out of scope)

- Full truck routing, distance-based freight, axle-weight physics and CDL/exemption enforcement are engine-owned. This prompt requires their outcomes to be surfaced, not reimplemented.
- Whether a trucking crew should ever unlock owned-truck dispatch is a core design choice; here the crew is only capacity and cost.
- The catalog has no named trucking company identity; a named provider with a portrait would be content/catalog work.
