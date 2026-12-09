# Identity-preserved settlement - gameplay UX prompt

> Adapted from `prompts/sales-prompts/25-identity-preserved-settlement-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Run a specialty grain contract like a craftsman: clean the bins, prove the isolation, pass the sample test - and earn the capped premium that says "this is exactly what the buyer asked for."

## Goals

- Make an identity-preserved (IP) contract a checklist the player can understand: cleanout, isolation, off-type tolerance, refuge.
- Show the premium and its cap before signing and at settlement.
- Fail closed in the fiction: one missed gate means the lot is downgraded or discounted, never quietly paid as premium.
- Teach the difference between a conforming lot and a failed lot with concrete numbers.
- Make the evidence feel like farm work - hours of cleanout, measured distance, a sample bag - not paperwork noise.

## Where it appears

- **Guided Farm:** a Specialty contract card; an IP checklist panel; a lot "conformance" badge; the settlement preview and receipt.
- **Manual:** specialty market tool forms for signing, documenting, sampling and settling; the gate readout.
- **AI cockpit:** the model's sign, document, sample and settle calls with each gate's result and the final cents per bushel.

## Core loop

1. **Notice** a specialty offer with its premium, cap and required gates.
2. **Choose** to sign, and then work the gates: cleanout hours, isolation distance, off-type sample, refuge share.
3. **Confirm** each gate with evidence and see it turn green - or stay red with the reason.
4. **Deliver and settle:** the settlement preview shows conforming premium or failed-lot discount.
5. **Learn:** the settlement receipt explains exactly which gate decided the price.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Sign specialty contract | Market > Specialty > Sign | Offer, quantity, delivery window | Contract appears with gates and cap |
| Log cleanout | Contract card > Cleanout | Machine and bin hours | Cleanout gate met or short with hours remaining |
| Record isolation | Contract card > Isolation | Distance measured | Gate met if the distance is above the requirement |
| Submit sample | Contract card > Sample | Lot, sample result | Off-type share compared to tolerance |
| Confirm refuge | Contract card > Refuge | Refuge acres or share | Refuge gate met or unmet |
| Settle delivery | Contract card > Settle | Lot, quantity | Premium or discount posted to cash or receivable |

## Screens and panels

- **Contract card:** buyer, premium per bushel, cap, delivery window, and a gate checklist with four rows.
- **Gate row:** name, requirement ("50 m isolation"), your value, a met/unmet chip, the evidence attached, and a fix button.
- **Lot conformance badge:** Conforming, At risk or Failed with the deciding gate.
- **Settlement preview:** gross value, premium (capped), discount if failed, fees and net.
- **Settlement receipt:** a line-by-line story of the gates and the final price.
- **Empty state:** "No specialty contracts yet. Buyers post them in the Market."

## Feedback and consequences

- **Before commitment:** premium, cap, every gate's requirement and your current value.
- **After commitment:** gate changes, contract status, settlement receipt, journal and inbox.
- **Warnings:** "Premium capped at 500 cents/bu - extra conformance is not paid", "Off-type 3.4% exceeds the 2% tolerance - this lot will be downgraded", "Cleanout evidence missing - 0/0 is not proof".
- **Fail-closed promise:** the UI never shows premium for a lot with any red gate.

## Progression and unlocks

- **New player:** first specialty offer after the first stored grain lot; guided "What is identity preservation?" lesson.
- **Mid game:** multiple contracts, sample testing and the refuge requirement.
- **Later:** contract history, buyer-specific tolerances and AI cockpit comparison of conforming versus failed lots.

## Failure and recovery

- "Off-type tolerance exceeded." -> "Blend down and resample" or "Sell as commodity".
- "Isolation distance not met." -> a map view of the field and the required buffer.
- "Cleanout hours incomplete: 1.5 of 4 h logged." -> "Log more cleanout" with the machine list.
- "Refuge share below 20%." -> "Plant refuge acres" or "Buy refuge credit" if available.
- A failed settlement keeps the contract open for the remaining quantity if the buyer allows it, or closes it with a final receipt.

## Workers and automation

- Cleanout and hauling are chores; the crew panel shows who is cleaning which machine and how many hours remain.
- A trained crew reduces cleanout hours needed; the effect is stated.
- In AI mode the cockpit shows each gate the model checked and the one it missed, if any.

## Accessibility and comfort

- Keyboard path: Market > Specialty > contract > gate > evidence > settle.
- Gates use check/cross icons plus words, not color alone.
- Distances, percentages and cents per bushel carry units everywhere.
- The checklist reads as a list with a summary sentence at the top.
- Reduced motion disables the bin-sweep animation.

## Acceptance criteria

- [ ] A player can see every gate, its requirement and their current value before signing.
- [ ] Each gate blocks the premium when unmet, with the reason shown.
- [ ] The premium cap is displayed and enforced in the settlement preview.
- [ ] A failed gate produces a discount or rejection on the receipt, never the full premium.
- [ ] The settlement receipt explains which gate set the final price.
- [ ] Cleanout evidence requires real logged hours; an empty log is shown as missing, not met.
- [ ] The player can fix a red gate before delivery and watch it turn green.
- [ ] The result appears in the journal and inbox and links to the contract and lot.

## Core dependencies (out of scope)

- Premium rates, the cap, failed-lot discounts and tolerance values are catalog and engine calibration.
- Which specialty products exist and their units are catalog truth.
- Buyer contract terms and delivery windows are marketing-channel rules.
