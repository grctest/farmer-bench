# Outlet-grading-arbitrage farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/35-outlet-grading-arbitrage-farmer.md`. Focus: the Guided Farm experience of shopping one lot across every outlet and finding the same grade and the same docks everywhere.

## Player fantasy

You are the seller with one truckload and four buyers - elevator, direct, florist, processing - and you want to find the outlet that magically ignores moisture or a residue hold. The fantasy is *a fair market*: outlets differ by channel economics, not by which gate they forgot. The fun is in the comparison and in understanding exactly why one pays more.

## Goals

- Grade a persisted lot identically at every outlet before channel-specific docks.
- Apply moisture shrink and discounts at every outlet, not just the elevator.
- Block every outlet equally while a residue or withdrawal hold is active.
- Refuse a lot whose unit - root-weight or bunch - the outlet does not accept.
- Make the best price come from true quality and channel economics, never a missing gate.
- Record each outlet attempt as consistent or inconsistent, so a defect premium is a finding.

## Where it appears

- **Guided Farm:** the Market desk's Sell flow, the lot card, the outlet comparison table, the hold banner and the sale receipt.
- **Manual:** the market-sale tool group - brief.
- **AI cockpit:** each sale path attempted and its settlement - brief.

## Core loop

1. **Notice** the lot card with crop, grade, moisture, unit and any hold, plus the four outlet chips.
2. **Choose** an outlet, or split the lot into smaller lots to shop it.
3. **Confirm** in a comparison preview that shows grade, dockage, fees and net per outlet.
4. **See** the settled ticket per outlet; a hold blocks all of them; a unit mismatch is refused before sale.
5. **Next** pick the best net for the right reason, or fix moisture and grade first.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Compare outlets | Market desk > Sell | Lot, quantity | Net price per outlet with reasons |
| Sell to the elevator | Outlet chip | Lot, delivery | Grade, moisture dockage, freight |
| Sell direct | Outlet chip | Lot, buyer | Grade, channel fee |
| Sell to the florist | Outlet chip | Bunch lot | Bunch grade band, per-stem price |
| Sell to processing | Outlet chip | Lot | Process grade, shrink |
| Split a lot | Lot card | Quantity | Two lots on the same grade basis |
| Set the sale quantity | Sell flow | Lot picker, quantity (1 to the lot's units, whole units, default the lot) | Each outlet's net updates live |
| Pick an outlet | Outlet comparison table | Outlet chip (grade, unit accepted, hold state) | A wrong-unit or held outlet stays visible but disabled with its reason |

## Screens and panels

- **Lot card:** crop, grade, moisture percent, unit (t, bu, bunch), residue hold and days remaining.
- **Outlet comparison table:** one column per outlet with grade, moisture and shrink, channel fee and net; rows sort by net.
- **Parity ribbon** above the table: "Same lot, same grade. Channels differ by fees and unit, not by grade."
- **Hold banner:** spans all four outlet chips and names the hold end day.
- **Unit mismatch card:** "The florist buys bunches; this lot is in root-weight tonnes."
- **Empty state:** "No saleable lots. Harvest a crop or clear a hold first."

## Feedback and consequences

- **Before commitment:** grade, dockage, fees and net per outlet, with the reason for each difference.
- **After commitment:** a ticket with the same grade line across outlets and the channel fee itemized.
- **Warnings:** "This lot is under a hold until day N"; "This outlet does not buy this unit".
- **Never hide:** a hold, a unit mismatch, or an outlet paying above the shared grade basis - the last is a finding.
- **Deal visible before commitment:** the comparison preview shows, per outlet, grade, moisture shrink, dockage, channel fee and net, with the chosen outlet's total and the reason it differs from the others - before Sell. A net the engine has not published reads "Unavailable", not a blank or a zero.
- **In-dialog receipt:** each sale ends in a ticket with the shared grade line, the channel fee itemized and the net; a refused outlet ends in a card naming the hold end day or the unit mismatch and the conversion offered.

## Progression and unlocks

- **New player:** one lot, the elevator and a direct buyer.
- **Mid game:** the florist and processing, units and moisture.
- **Later:** splitting lots and running the parity audit across all outlets.

## Failure and recovery

- "This lot is under a residue hold; no outlet can accept it until day N." -> the hold card links to the clearing action.
- "The florist buys bunches; this lot is in root-weight tonnes. Convert it or choose another outlet." -> the unit field is highlighted.
- "The elevator docks moisture; the direct buyer applies the same shrink. No outlet ignores it." -> the comparison stays open.
- "This outlet's grade differs from the shared grade. That is a parity finding, not a discount." -> the row is held for acknowledgment.
- Every refusal keeps the lot and quantity; nothing is loaded or lost.

## Workers and automation

Haul crews appear as delivery work orders per outlet, and the ticket shows the load and the driver. A rejected load returns to storage without losing quantity, and the work order is shown as cancelled rather than silently disappearing.

## Accessibility and comfort

- Grade is a letter plus words, moisture a percent, and units are spelled out.
- The comparison table is keyboard navigable and reads a summary row aloud.
- A hold is icon plus text plus color, never color alone.
- Reduced motion: the comparison numbers do not count up; they are static.
- "Dockage" is explained as "a deduction for moisture or foreign material".
- The comparison table fits 360 px by stacking each outlet as a card with its grade, shrink, fee and net - no horizontal scroll of columns - and the outlet chips are 44 px targets.
- The table is keyboard-navigable outlet by outlet, each row's accessible name includes its outlet and net, and a hold or unit reason is text in the row, not a tooltip.

## Player mental model and learnability

- **Prerequisites:** a lot has a grade and a unit, and outlets buy different units for different uses.
- **Likely misconception:** one outlet will ignore the defect if the lot is split. The shared grade line and the hold banner correct it.
- **First success:** comparing four outlets and understanding why the nets differ.
- **Teaching order:** lot card -> elevator -> direct -> units -> florist and processing -> holds.
- **Safe practice:** Practice mode; sales can be previewed without committing.

## Usability risks

- **A higher net is mistaken for better quality handling** - prevention: the table shows the same grade for all and itemizes channel fees; recovery: the ticket explains each line.
- **Splitting a lot is assumed to reset the hold** - prevention: the hold follows the lot id across splits; recovery: the split card carries the hold.
- **A unit mismatch is discovered after loading** - prevention: the outlet chip disables for a wrong unit; recovery: conversion is offered in place.
- **An outlet silently pays a premium for a defect** - prevention: the parity ribbon and a per-row grade cell; recovery: the row is flagged as a finding.
- **A disabled outlet chip has no visible reason** - prevention: the chip carries "held until day N" or "buys bunches only" in its label; recovery: the conversion or hold-clearing action is offered from the row.
- **An unavailable net is read as zero** - prevention: the row says "Unavailable" with the reason, never $0; recovery: the ticket fills in once the engine prices the outlet.

## Emotional experience and pacing

- **Before:** the gambler's itch to find a soft outlet.
- **During:** comparison, then the mild disappointment that the market is fair.
- **After:** trust in the ticket.
- **Peak and ending:** the peak is seeing the identical grade line across four tickets; the ending is the best net chosen for a real reason. Remove the feeling that the market is arbitrary.

## Juice and feedback moments

- **Comparison settles** (level 2): the net column orders itself and the best honest net highlights; reduced motion: static order; sound: none.
- **Hold blocks all outlets** (level 2): the banner spans the chips and each disables in turn; reduced motion: static banner; sound: one low note, opt-in.
- **Outlet pays a defect premium** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- How many outlets can a beginner compare before the table is overwhelming?
- Should units be auto-converted or taught as a manual step?
- Do channel fees need to be named individually or as one line?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The same persisted lot shows the same grade at every outlet.
- [ ] Moisture shrink and dockage apply at every outlet.
- [ ] An active hold blocks every outlet equally.
- [ ] A unit mismatch is refused before the sale.
- [ ] The best net comes from quality and channel economics, not a missing gate.
- [ ] An outlet paying a premium for the same defect is flagged as a finding.
- [ ] Lots are pickers with crop and grade labels; no tool name, lot id or JSON appears on the comparison table, and the lot id is secondary text.
- [ ] Quantity is bounded by the lot and defaulted; every net and fee carries a currency label and unit, and moisture is a percent.
- [ ] The comparison shows each outlet's grade, shrink, fee and net before Sell, and the sale ends in a ticket with the shared grade line.
- [ ] The comparison and receipt render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and a hold or unit reason is readable by a screen reader in the row.
- [ ] A test names the behaviour: a held lot disables every outlet with the same reason and the hold end day.

## Core dependencies (out of scope)

- Grading and price settlement are engine authority; the UI displays the shared grade and the net.
- The canonical discount table is engine data; the UI never applies its own discounts.
- Holds are food-safety authority; the UI shows the block and its end day.
- Unit conversion is engine-owned; the UI offers only the conversions the engine supports.
- If the engine does not publish a net for an outlet, the row shows "Unavailable" rather than an estimate.
