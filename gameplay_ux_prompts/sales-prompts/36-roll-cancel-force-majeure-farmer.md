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

- Roll uses a date picker bounded to the contract's remaining windows (dates past the final window are disabled with the reason), the claim event is a select, and evidence is attached per item with a file picker; the buyback price is read-only, so there is no price field to bound.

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
- **In-dialog receipt:** every action ends on a receipt stage in the dialog - action, fee or buyback, cash before and after, new contract state - with "Back to contracts"; the force-majeure verdict (granted or refused) lands there too, not in a toast.
- **Deal visible before commitment:** the fee preview shows the exact fee, cash after and the contract's new state beside Confirm, and the options drawer keeps the three costs side by side so the chosen escape is compared before it is taken.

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
- Keyboard path is complete: the options drawer columns are reachable in order, the roll calendar is arrow-key navigable, and Escape closes the force-majeure dialog with a discard guard when evidence is attached.
- At 360 px the three option columns stack as three labelled sections (Roll, Cancel, Claim) each keeping its cost and "best when" sentence; no horizontal overflow, and Preview and Confirm stay 44 px in a sticky footer.
- Axe is clean (no serious/critical) on the contract card, options drawer and force-majeure dialog, and evidence statuses are announced as words.

## Player mental model and learnability

- **Prerequisites:** the student holds an active contract and knows delivery has a window.
- **Likely misconception:** escaping a contract is free or always possible. Roll costs a fee, cancel costs a buyback, and force majeure needs evidence.
- **First success:** open the options drawer, compare all three costs, roll one contract and see the new window on the card with the fee on the receipt.
- **Teaching order:** roll as "move the date", the fee preview, cancel and buyback, the claim evidence gate, comparing all three.
- **Safe practice:** only rolling exists at first, explained simply; the options drawer previews each action without committing.

## Usability risks

- **Choosing an action without comparing** - prevention: the options drawer shows three columns with cost and a "best when" sentence; recovery: the receipt states what the choice cost versus the alternative.
- **Claiming relief without matching evidence** - prevention: the force-majeure dialog lists the event-specific evidence and a gate status; recovery: the refusal shows what is expected.
- **Cancelling when rolling is cheaper** - prevention: "Cancelling costs more than rolling today" warning; recovery: "keep contract" is offered beside the buyback.
- **Rolling past the final window** - prevention: the roll calendar blocks dates past the contract's end; recovery: "Cancel or deliver" options are shown.
- **A missing fee read as zero** - prevention: an unpublished fee for a window shows "fee not published" and blocks Confirm, never a $0 line; recovery: another window or the fee-band view explains the range.
- **A disabled action with an invisible reason** - prevention: a Roll or Claim disabled by the window or event says why on the column; recovery: the options drawer points to what is still available.
- **Estimate dressed as settled** - prevention: the relief likelihood and any projected fee are marked "(estimate)"; only the receipt's posted fee and cash-after are settled.

## Emotional experience and pacing

- **Before:** pressure when a window tightens or the market shifts.
- **During:** deliberate comparison of three priced escapes.
- **After:** relief when the choice was cheap; an honest lesson when it was expensive.
- **Peak and ending:** the fee preview is the peak; the receipt with cash before and after is the ending. Remove regret-by-hidden-fee: every fee is previewed and posted.

## Juice and feedback moments

- **Options drawer** (level 1): three columns align on the same fee basis; reduced motion: text table; sound: none.
- **Roll confirm** (level 2): the delivery date slides to its new window on the card; reduced motion: date text change; sound: none.
- **Force-majeure claim** (level 3): evidence items check, then the gate grants or refuses relief; reduced motion: text verdict; sound: none.
- **Cancel** (level 2): the contract tears in two with the buyback price shown; reduced motion: status change; sound: paper tear, opt-in.

## Open questions

- Do students compare all three options before acting, or fixate on the first one they see?
- Is a refuse-after-evidence attempt the best way to teach the gate?
- Should the fee band be shown before or after the exact fee?

## Acceptance criteria

- [ ] Roll, cancel and claim are each visible with a cost or evidence requirement before use.
- [ ] Each action shows a preview of cash and contract state.
- [ ] The fee charged matches the preview and appears on the receipt.
- [ ] A force-majeure claim without evidence is refused and lists what is needed.
- [ ] A claim with valid evidence grants relief and the contract state reflects it.
- [ ] Cancellation uses an engine buyback price the player cannot type.
- [ ] The player can compare the cost of all three options side by side.
- [ ] The result appears in the journal and inbox and links to the contract.
- [ ] No raw tool name, event code or JSON appears on the contract card; event and evidence read as words.
- [ ] Roll dates are bounded to the contract's windows, fees are unit-labelled, and an unpublished fee is shown as missing and blocks Confirm.
- [ ] The fee preview shows cash after and the new contract state before commitment, and each action ends on an in-dialog receipt.
- [ ] A test names the fee honesty: the fee charged equals the fee previewed, and a claim without matching evidence leaves the contract unchanged.
- [ ] The dialog is axe-clean, has no horizontal overflow at 360 px, and returns focus to the contract card on Escape.

## Core dependencies (out of scope)

- Fee bands, buyback pricing, evidence requirements and relief rules are calibrated finance and compliance values.
- Which events qualify as force majeure is engine policy.
- Spot prices for the buyback come from the market system.
