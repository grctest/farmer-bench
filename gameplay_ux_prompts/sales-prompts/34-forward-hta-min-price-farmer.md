# Forward, HTA and minimum-price contracts - gameplay UX prompt

> Adapted from `prompts/sales-prompts/34-forward-hta-min-price-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Play the price game like a seasoned marketer: lock some grain for certainty, leave some on HTA for upside, and pay a little for a floor that protects you if the market falls - then see exactly what each choice paid.

## Goals

- Make the four contract variants understandable side by side: locked, HTA (basis/spot), basis spread and minimum price (floor).
- Show fees before signing, and show them again on the settlement receipt.
- Make the moisture gate fair and visible: a wet delivery is repriced or rejected at the gate with a fix path.
- Make shortfall real: undelivered bushels create a buyback payable the player must plan for.
- Teach the trade-off with numbers: certainty versus upside versus cost of protection.

## Where it appears

- **Guided Farm:** Market > Forward offers; a Contract compare card; the Contracts portfolio screen; the settlement preview and receipt.
- **Manual:** the forward contract signing form with variant picker, the contract ledger and the delivery gate panel.
- **AI cockpit:** the model's variant choice, fee lines, delivery outcomes and shortfall postings.

## Core loop

1. **Notice** forward offers with the four variant tabs and their price formulas in plain words.
2. **Compare** "if the market rises / falls" outcomes for each variant.
3. **Sign** a contract with the fee shown up front.
4. **Deliver** conforming grain; if it is too wet, dry it or accept the gate's repricing.
5. **Settle:** see the final price, fee and any shortfall buyback posted.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse offers | Market > Forward | Crop, buyer | Four variants with prices and fee bands |
| Compare variants | Offer card > Compare | Quantity | Side-by-side rise/fall outcomes |
| Sign contract | Offer card > Sign | Variant, quantity, delivery window | Contract persists with fees disclosed |
| Deliver | Contract card > Deliver | Lot, quantity | Gate checks moisture and grade |
| Settle | Contract card > Settle | - | Posts cash or receivable at the variant price |
| Review shortfall | Settlement receipt | - | Shows the buyback payable for undelivered quantity |

## Screens and panels

- **Offer board:** buyer, crop, delivery window, and four variant cards with a one-line formula each.
- **Compare drawer:** a slider for a hypothetical market move, showing the payout for each variant and the fee.
- **Contract card:** variant badge, quantity delivered/remaining, pricing type, fee paid and status.
- **Delivery gate:** moisture reading, threshold, and options: dry first, deliver at a repriced rate, or cancel.
- **Settlement receipt:** final price basis, variant, fee, shortfall line if any, and net.
- **Empty state:** "No forward offers yet. Buyers post them before harvest."

## Feedback and consequences

- **Before signing:** price formula, fee, shortfall penalty and what happens if the market moves.
- **Before delivery:** moisture reading versus the gate and the cost to dry.
- **After settlement:** receipt with each line and the variant's realized outcome.
- **Warnings:** "Delivering below the moisture limit will be repriced", "You are short 200 bu - a buyback will be charged", "Minimum-price protection costs X but caps the upside above the floor".

## Progression and unlocks

- **New player:** only locked and HTA contracts, with a guided compare.
- **Mid game:** basis and minimum-price variants, moisture gates and the shortfall.
- **Later:** a portfolio view across buyers and the AI cockpit's variant results.

## Failure and recovery

- "This delivery is too wet for the contract." -> "Dry first" with cost, or "Deliver at the repriced rate".
- "You have a shortfall." -> the buyback amount, the option to source grain elsewhere, and the payable on the receipt.
- "The contract expired undelivered." -> the final penalty and a lesson recap.
- A caller-supplied price is rejected with "The contract price is set by the market formula".

## Workers and automation

- Hauling and drying are chores; the crew panel shows availability around the delivery window.
- Automation can remind the player of the window and the moisture target, but delivery is a decision.
- In AI mode the cockpit shows which variant the model chose and how it paid out.

## Accessibility and comfort

- Keyboard path: Market > Forward > offer > Compare > Sign.
- Variant cards use text labels and a consistent icon set.
- Prices and fees are tabular with units; the compare table has a text summary.
- Moisture is shown as a number with the threshold beside it.
- Reduced motion disables the contract-stamp animation.

## Acceptance criteria

- [ ] All four variants are visible with a plain-language formula before signing.
- [ ] Fees for the chosen variant are disclosed at signing and on the receipt.
- [ ] The compare view shows outcomes if the market rises and if it falls.
- [ ] A moisture-failing delivery is repriced or rejected at the gate, with a fix option.
- [ ] A shortfall posts a real buyback payable and is visible on the contract and receipt.
- [ ] The final settled price matches the signed variant's formula.
- [ ] The player cannot set a contract price.
- [ ] The result appears in the journal and inbox and links to the contract and receipt.

## Core dependencies (out of scope)

- Premium basis points, minimum-price fees, shortfall penalties and moisture gates are calibrated finance values.
- Futures/spot price paths and basis formation come from the market system.
- Which variants a buyer offers is catalog truth.
