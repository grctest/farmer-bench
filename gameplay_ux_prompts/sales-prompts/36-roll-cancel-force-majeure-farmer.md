# Contract roll, cancel and force majeure - gameplay UX prompt

> Adapted from `prompts/sales-prompts/36-roll-cancel-force-majeure-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Keep your contracts flexible without keeping them free: roll a delivery when the market shifts, buy your way out when you must, and claim relief after a disaster - with the paperwork to prove it.

## Goals

- Make the three escape hatches clear and priced: roll, cancel at a spot buyback, and force majeure.
- Show every fee before the player commits, and post it honestly afterward.
- Make the force-majeure gate evidence-based: a claim without proof is refused with a checklist.
- Teach when each option is better: roll for timing, cancel for exit, force majeure for the unforeseeable.
- Keep the contract state visible through every change.

## Where it appears

- **Guided Farm:** the Contracts portfolio; a contract card with Roll, Cancel and Claim relief actions; the Fee preview dialog; the claim evidence dialog.
- **Manual:** the roll form, the cancellation form with buyback price, and the force-majeure claim form.
- **AI cockpit:** the model's action choice, the fee it paid and the claim evidence it presented.

## Core loop

1. **Notice** a contract at risk: price moved, delivery window tight, or a disaster event.
2. **Choose** Roll, Cancel or Claim relief, with the reason.
3. **Preview** the fee, new date or buyback, and the resulting contract state.
4. **Confirm** and see cash leave and the contract update.
5. **Learn** from the receipt: what the choice cost versus the alternative.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Roll contract | Contract card > Roll | New window | Pays the roll fee; delivery date moves |
| Cancel contract | Contract card > Cancel | - | Spot buyback price and penalty applied |
| Claim force majeure | Contract card > Claim relief | Event, evidence | Gate check; relief granted or refused |
| Compare options | Contract card > Options | - | Side-by-side fees and outcomes |
| View fee band | Options drawer | - | The published fee range for this action |

## Screens and panels

- **Contract card:** buyer, crop, quantity, delivery window, pricing type and status.
- **Options drawer:** three columns - Roll, Cancel, Claim - each with cost, outcome and a "best when" sentence.
- **Fee preview:** exact fee, cash after, and the contract's new state.
- **Force majeure dialog:** the event selector, evidence checklist (weather record, field photo, loss report), and a gate status.
- **Receipt:** action, fee, cash before/after, contract state.
- **Empty state:** "No active contracts. Sign one in the Market."

## Feedback and consequences

- **Before commitment:** fee, buyback price, relief likelihood and the consequence of doing nothing.
- **After commitment:** cash change, contract state, journal and inbox.
- **Warnings:** "Cancelling costs more than rolling today", "Without evidence the relief claim will be refused", "This roll pushes delivery past your harvest window".

## Progression and unlocks

- **New player:** only a roll is available, explained as "move the date".
- **Mid game:** cancellation with the buyback, and the first force-majeure event.
- **Later:** fee-band comparison and a claim history.

## Failure and recovery

- "Force majeure refused: evidence does not match the event." -> the checklist shows what is expected.
- "The buyback costs more than the contract's remaining value." -> a warning and a "keep contract" alternative.
- "You cannot roll past the contract's final window." -> "Cancel or deliver" options.
- Fees always appear on the receipt, never only in a tooltip.

## Workers and automation

- Gathering evidence for a claim is a chore (photograph the field, collect the weather record); the crew panel shows it.
- Automation can draft a claim, but the player approves the evidence.
- In AI mode the cockpit shows whether the model chose the cheapest option and what it claimed.

## Accessibility and comfort

- Keyboard path: Contracts > card > Options > action > preview > confirm.
- Three options are compared as text columns with a summary sentence.
- Fees and cash changes are tabular with currency.
- Evidence status uses words.
- Reduced motion disables the contract-tear animation on cancel.

## Acceptance criteria

- [ ] Roll, cancel and claim are each visible with a cost or evidence requirement before use.
- [ ] Each action shows a preview of cash and contract state.
- [ ] The fee charged matches the preview and appears on the receipt.
- [ ] A force-majeure claim without evidence is refused and lists what is needed.
- [ ] A claim with valid evidence grants relief and the contract state reflects it.
- [ ] Cancellation uses an engine buyback price the player cannot type.
- [ ] The player can compare the cost of all three options side by side.
- [ ] The result appears in the journal and inbox and links to the contract.

## Core dependencies (out of scope)

- Fee bands, buyback pricing, evidence requirements and relief rules are calibrated finance and compliance values.
- Which events qualify as force majeure is engine policy.
- Spot prices for the buyback come from the market system.
