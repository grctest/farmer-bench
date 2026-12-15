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

- Every gate input is the most specific control: a machine/bin picker for cleanout (never a typed id), a bounded number with its unit for hours and metres, a sample picker plus the measured off-type share for the sample gate, and a refuge share clamped to the contract's allowed range; each field is prefilled from the lot and contract where a safe default exists.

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
- **In-dialog receipt:** settling ends on a receipt stage inside the same dialog - gate verdicts, premium earned versus capped, discount, fees and net - that stays until dismissed, with a "Do another lot" action; it is never replaced by a toast.
- **Deal visible before commitment:** the Settle form shows gross, capped premium, discount if failed, fees and net beside the confirm button, with the cash-before to cash-after line, before the player commits.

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
- The whole flow is keyboard-complete: tab reaches every gate row, its fix button and the evidence control, Escape closes the gate dialog with a discard guard, and focus returns to the gate row that opened it.
- At 360 px the four gate rows stack with the requirement and your value wrapping under the name; nothing scrolls sideways, and every chip and fix button is at least 44 px tall.
- Axe reports no serious or critical violations on the contract card and with the settle dialog open, and each gate control's accessible name matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student has stored grain lots, can read a contract card, and knows premiums exist.
- **Likely misconception:** a premium contract pays the premium once signed. Each gate must be met with evidence, and one red gate downgrades the lot.
- **First success:** sign an IP contract, meet the cleanout gate with logged hours, and settle one lot with the conforming premium itemized on the receipt.
- **Teaching order:** terms and cap, the four gates, evidence, sampling and tolerance, settlement preview, the receipt's gate story.
- **Safe practice:** a guided lesson after the first stored lot; gate rows with fix buttons; a side-by-side conforming versus failed settlement.

## Usability risks

- **Treating an empty cleanout log (0/0) as met** - prevention: an empty log reads "missing", never green; recovery: "Log more cleanout" with the machine list.
- **Missing the premium cap** - prevention: the cap is shown at signing and the settlement preview clamps the premium with a note; recovery: the receipt explains the unearned extra.
- **Delivering with a red gate and expecting the premium** - prevention: the fail-closed promise - no premium is ever shown beside a red gate; recovery: settlement shows the discount and the deciding gate.
- **Trusting off-type 3.4% against a 2% tolerance as a detail** - prevention: the sample gate shows the measured share beside the tolerance; recovery: "Blend down and resample" or "Sell as commodity".
- **Fix button disabled with no visible reason** - prevention: a gate that cannot be fixed before the window (e.g. no machine free for cleanout) says why on the row, not in a tooltip; recovery: the row links to the machine list or offers "Sell as commodity".
- **Estimate dressed as settled** - prevention: the settlement preview's premium and net are marked "(estimate)" until the elevator's sample is final, and the receipt is the only place the settled cents per bushel appear.

## Emotional experience and pacing

- **Before:** craftsman's ambition and the appeal of a premium.
- **During:** a careful checklist rhythm - some tedium, but visible progress.
- **After:** pride on a conforming ticket; a lesson, not a shrug, on a failed one.
- **Peak and ending:** the sample result is the peak; the settlement receipt explaining the deciding gate is the ending. Remove mystery: every cent per bushel is attributed.

## Juice and feedback moments

- **Gate turns green** (level 2): the row chip flips and the evidence icon attaches; reduced motion: chip swap; sound: none.
- **Sample result** (level 2): the off-type share slides against the tolerance marker; reduced motion: static bar with numbers; sound: none.
- **Cleanout progress** (level 1): the bin-sweep plays while hours accumulate against the requirement; reduced motion: progress bar only; sound: none.
- **Settlement ticket** (level 3): premium (capped) and discount lines reveal in order down to net; reduced motion: full table; sound: receipt print, opt-in.

## Open questions

- Is four gates the right first lesson, or should the first contract have two?
- Do students read "premium capped" as a reason to stop conformance work, and is that the intended lesson?
- Is a failed lot better taught by a guided failure or only by the receipt?

## Acceptance criteria

- [ ] A player can see every gate, its requirement and their current value before signing.
- [ ] Each gate blocks the premium when unmet, with the reason shown.
- [ ] The premium cap is displayed and enforced in the settlement preview.
- [ ] A failed gate produces a discount or rejection on the receipt, never the full premium.
- [ ] The settlement receipt explains which gate set the final price.
- [ ] Cleanout evidence requires real logged hours; an empty log is shown as missing, not met.
- [ ] The player can fix a red gate before delivery and watch it turn green.
- [ ] The result appears in the journal and inbox and links to the contract and lot.
- [ ] No raw tool name, gate id or JSON appears on the contract card; evidence ids live only in a disclosure.
- [ ] Every gate number is bounded, carries its unit (hours, metres, percent, cents/bu) and is defaulted from the contract where safe.
- [ ] Each gate row shows the requirement next to the player's current value before any fix is attempted.
- [ ] Settlement ends on an in-dialog receipt with a "Do another lot" action, and a test names the fail-closed behaviour: a red gate can never render a premium.
- [ ] The settle dialog is axe-clean, has no horizontal overflow at 360 px, and returns focus to the gate row after Escape.

## Core dependencies (out of scope)

- Premium rates, the cap, failed-lot discounts and tolerance values are catalog and engine calibration.
- Which specialty products exist and their units are catalog truth.
- Buyer contract terms and delivery windows are marketing-channel rules.
