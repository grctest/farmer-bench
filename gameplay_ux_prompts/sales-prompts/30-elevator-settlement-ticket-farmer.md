# Elevator settlement ticket - gameplay UX prompt

> Adapted from `prompts/sales-prompts/30-elevator-settlement-ticket-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Stand at the scale house while the probe takes your grain, the grader calls the defects, and the ticket prints - then learn to read every line and argue with none of them because the math is honest.

## Goals

- Make the settlement ticket the centerpiece: every line item readable and adding up.
- Make inspection defects visible: moisture, damage, foreign material and test weight, each with its dockage.
- Warn before bin-mixing lots of different quality, and show how mixing changes the ticket.
- Guarantee the displayed grade, discounts and total agree with what is posted to cash.
- Teach the player to improve a lot before hauling: dry it, clean it, or keep lots separate.

## Where it appears

- **Guided Farm:** the Elevator card; a Haul and settle flow; the Settlement ticket panel; a bin-mixing warning dialog.
- **Manual:** the elevator settlement form, the inspection readout and the lot quality table.
- **AI cockpit:** the model's haul, settle and recompute calls with the ticket lines it expected and what posted.

## Core loop

1. **Notice** lot quality: moisture, damage, foreign material and grade estimate.
2. **Choose** a lot and destination; decide whether to dry or clean first.
3. **Book and haul** the load to the elevator.
4. **Watch inspection:** defects revealed, grade assigned, dockage applied, ticket printed.
5. **Read and learn:** compare the estimated and final ticket, then adjust the next load.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect lot | Holdings > lot > Quality | Lot | Moisture, damage, foreign material, test weight |
| Book haul | Elevator card > Book | Lot, truck, day | Delivery slot and expected ticket estimate |
| Haul load | Booking > Haul | Load | Grain arrives; inspection runs |
| Settle elevator | Settlement ticket > Settle | Ticket | Posts net cash or receivable |
| Recompute ticket | Ticket > Show math | - | Line-by-line breakdown matching the total |
| Split lots | Holdings > lot > Split | Lot, quantity | Prevents bin-mixing different qualities |

- Booking uses specific controls: a lot picker with quality summary, a truck picker showing capacity and availability, and a day picker bounded to the elevator's open slots; the split quantity is bounded to the lot with a unit chip and a whole-bushel step.

## Screens and panels

- **Elevator card:** open slots, queue, today's posted bids and a "settle due tickets" badge.
- **Inspection panel:** each defect with a gauge, the grade it implies and the discount it triggers.
- **Settlement ticket:** header with date, buyer, truck and lot; line items for gross, each defect dockage, grade discount, moisture shrink, handling and net; a large total.
- **Bin-mixing warning:** "Mixing grade A and grade C in one load prices the whole load at grade C. Split instead?"
- **Receipt:** posted amount and whether it went to cash or a receivable.
- **Empty state:** "No loads at the elevator. Book a haul when a lot is ready."

## Feedback and consequences

- **Before commitment:** estimated ticket with ranges, the drying or cleaning cost if chosen, and the bin-mixing warning.
- **After commitment:** final ticket with each line, posted amount, journal and inbox.
- **Warnings:** "Moisture 16.8% - drying recommended", "Foreign material high - clean before hauling", "This ticket total does not match the posted amount" (never allowed to happen silently; if it does, the receipt is flagged and the seller is shown the discrepancy).
- **Teaching moment:** expand a dockage line to see "2% moisture over standard x 1.2% shrink x 500 bu = X bu deducted".
- **In-dialog receipt:** settling ends on a receipt stage in the ticket panel - posted amount, cash or receivable, ticket number and the summary sentence - with a "Book another haul" action; it stays until dismissed.
- **Deal visible before commitment:** the pre-haul estimate shows the expected ticket range, the drying or cleaning cost, and the posted amount it implies, beside the haul button, marked "(estimate)" until inspection settles it.

## Progression and unlocks

- **New player:** a simple ticket with only moisture and grade.
- **Mid game:** damage, foreign material, bin-mixing and drying decisions.
- **Later:** multiple elevators with different grading, premium lots and AI cockpit ticket comparisons.

## Failure and recovery

- "The elevator rejected this load." -> "Re-dry" or "Haul to another buyer" with the reason.
- "This lot is too wet to accept." -> "Dry first" with cost and time.
- "You are about to mix lots of different grades." -> "Split" or "Continue at the lower grade".
- "The ticket total differs from posted cash." -> a locked settlement with "Request review" and the two numbers side by side.

## Workers and automation

- Hauling and drying are chores; the crew panel shows truck and dryer availability.
- The trucker can deliver but the player decides whether to accept dockage.
- In AI mode the cockpit shows whether the model inspected before hauling and what dockage it accepted.

## Accessibility and comfort

- Keyboard path: Elevator > Book > Haul > Ticket > Settle.
- The ticket is a semantic table with a text summary ("You delivered 500 bu, lost 12 bu to moisture, grade 2 discount 8 cents/bu, net $...").
- Grades use text labels; dockage shows both percentage and bushels.
- Numbers align in tabular columns.
- Reduced motion disables the scale-house animations.
- Keyboard path is complete: the ticket table's dockage rows expand with Enter, "Show math" is reachable without a pointer, and Escape closes the bin-mixing warning with focus returning to the haul button.
- At 360 px the ticket keeps its line items as one labelled row per item (label, amount, unit) and the total stays visible in a sticky summary; no horizontal overflow, and Settle is a 44 px target.
- Axe is clean (no serious/critical) on the inspection panel and the ticket, and each dockage row's accessible name includes its percentage and bushels.

## Player mental model and learnability

- **Prerequisites:** the student has harvested a lot and can read moisture and quantity on a lot card.
- **Likely misconception:** the posted bid is what you get. Inspection defects and moisture shrink deduct from it, line by line, on the ticket.
- **First success:** haul one load, watch the inspection assign a grade, and read a ticket whose lines sum to the total.
- **Teaching order:** lot quality, booking a haul, inspection and grade, dockage lines, settling the ticket, drying or cleaning before hauling.
- **Safe practice:** a simple first ticket with only moisture and grade; "Show math" expands any line before the player settles.

## Usability risks

- **Bin-mixing lots of different quality** - prevention: the mixing warning states that the whole load prices at the lower grade; recovery: "Split" or "Continue at the lower grade" with the number shown.
- **Not drying before hauling** - prevention: "Moisture 16.8% - drying recommended" with the drying cost; recovery: dry first with cost and time, or accept the repriced ticket.
- **Assuming ticket total equals posted cash** - prevention: the total and posted amount are shown together; recovery: a mismatch locks settlement with "Request review" and both numbers side by side.
- **Reading grade discounts as arbitrary** - prevention: expandable math ("2% moisture over standard x 1.2% shrink x 500 bu = X bu deducted"); recovery: the teaching moment stays on the ticket.
- **A missing defect read as zero dockage** - prevention: an uninspected defect shows "not tested", never 0% or a full gauge; recovery: the inspection panel lists what is pending before Settle.
- **Estimate dressed as settled** - prevention: the pre-haul ticket is labelled "(estimate)" with ranges, and only the final ticket after inspection is unlabelled and posted.
- **A mismatch silently settled** - prevention: Settle is disabled while ticket total and posted amount differ; recovery: the flagged receipt with "Request review" and both numbers side by side.

## Emotional experience and pacing

- **Before:** anticipation - the scale house is the moment of truth.
- **During:** focused attention on the probe and the grader.
- **After:** satisfaction when the math is honest; fair frustration when a defect costs money but is explained.
- **Peak and ending:** the ticket printing is the peak; settling it is the ending. Remove suspicion: every line adds up.

## Juice and feedback moments

- **Inspection probe** (level 2): each defect gauge fills in turn with its grade implication; reduced motion: static gauges; sound: none.
- **Ticket prints** (level 3): line items stamp down in order and the total counts; reduced motion: full ticket; sound: dot-matrix print, opt-in.
- **Bin-mixing warning** (level 1): two grade chips collide and the warning shows the lower-grade price; reduced motion: static chips; sound: none.
- **Mismatch flag** (level 2): the two numbers highlight side by side on a locked settlement; reduced motion: same; sound: none.

## Open questions

- Do students learn dockage better from the ticket or from the pre-haul estimate?
- Is a grade letter or a defect list more motivating before hauling?
- How much of the ticket should be visible before settling versus after?

## Acceptance criteria

- [ ] Lot quality is visible before a haul is booked.
- [ ] Inspection reveals defects and changes the grade the elevator uses.
- [ ] Bin-mixing is warned about before the load is combined, with the grade consequence.
- [ ] Every ticket line item is labeled and the lines sum to the total.
- [ ] The ticket total equals the amount posted to cash or receivables.
- [ ] Drying or cleaning offers a cost and an expected improvement before the player chooses.
- [ ] A rejected load stays with the player, with the reason and a next step.
- [ ] The result appears in the journal and inbox and links to the ticket and receipt.
- [ ] No raw elevator id, ticket id or JSON appears on the ticket; the header shows buyer, truck and lot names, with ids in a disclosure.
- [ ] Every dockage line shows its percentage and bushels with units, and the total is reconciled against the posted amount before Settle is enabled.
- [ ] The pre-haul estimate is labelled and ranged; the settled ticket is visually distinct from it.
- [ ] Settling ends on an in-dialog receipt with a "Book another haul" action, and a test names the reconciliation: ticket total equals posted cash or receivable.
- [ ] The ticket is a semantic table, axe-clean, with no horizontal overflow at 360 px and its total visible without scrolling.

## Core dependencies (out of scope)

- Grading standards, dockage tables, moisture shrink, drying physics and handling fees are engine and catalog calibration.
- Elevator capacity and queue behavior belong to the logistics system.
- The exact numeric bases are engine truth; the UI's job is to display and reconcile them.
