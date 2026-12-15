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

- Signing uses specific controls: the lot and delivery window come from pickers, the quantity is bounded to the available grain with a unit chip, and the variant is a set of labelled cards (not a typed code); the compare slider is a bounded number with a unit and a stated starting value.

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
- **In-dialog receipt:** signing and settling each end on a receipt stage inside the dialog - variant, price basis, fee, shortfall line if any, net - with "Sign another" or "Deliver another lot"; the contract stamp lands on the receipt, not on a disappearing toast.
- **Deal visible before commitment:** the signing confirm repeats the formula, the fee, the shortfall penalty and the rise/fall outcomes from the compare beside the Sign button, before the contract exists.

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
- Keyboard path is complete: variant cards are a radio group with arrow-key selection, the compare slider is arrow-key operable, and Escape closes the signing dialog with a discard guard.
- At 360 px the four variant cards stack into a single column and the compare table becomes a per-variant list (rise, fall, fee), with no horizontal overflow; Sign and the fee chip stay 44 px in the sticky footer.
- Axe is clean (no serious/critical) on the offer board and the signing dialog, and the compare table's text summary matches the values it shows.

## Player mental model and learnability

- **Prerequisites:** the student knows grain can be sold later and that prices move both ways.
- **Likely misconception:** a forward contract always pays more. Each variant trades certainty, upside and protection cost differently, which is what the compare drawer shows.
- **First success:** compare locked versus HTA on a small quantity, sign one, deliver conforming grain and read the settled price against the variant formula.
- **Teaching order:** locked, HTA, the compare drawer, fees, the moisture gate, shortfall buyback, minimum-price protection.
- **Safe practice:** only locked and HTA at first with a guided compare; the compare drawer is a hypothetical slider that signs nothing.

## Usability risks

- **Signing without seeing the fee** - prevention: the fee is shown on the offer card and repeated in the signing confirm; recovery: the settlement receipt lists it again.
- **Delivering wet grain and expecting the contract price** - prevention: the moisture reading versus the gate is shown before delivery; recovery: "Dry first" with cost, or "Deliver at the repriced rate".
- **Discovering a shortfall after the window closes** - prevention: remaining quantity and a shortfall warning sit on the contract card; recovery: the buyback amount is posted with the option to source grain elsewhere.
- **Reading the compare outcomes as promises** - prevention: the compare drawer is labeled hypothetical with a slider; recovery: the receipt shows the variant's realized outcome.
- **A missing fee read as zero** - prevention: an unpublished fee shows "fee not published" and blocks Sign, never a $0 line; recovery: the offer card names which variant's fee is pending.
- **A disabled variant with an invisible reason** - prevention: a variant unavailable for the quantity or buyer stays on the board greyed with the reason ("requires a delivery window"), and the default selection skips it; recovery: the compare suggests a valid variant.
- **Estimate dressed as settled** - prevention: the moisture-gate repricing and the shortfall buyback are marked "(estimate)" until settlement posts them on the receipt.

## Emotional experience and pacing

- **Before:** strategic ambition - "play the price game."
- **During:** a satisfying tension between certainty and upside while comparing.
- **After:** clarity when the settlement matches the formula; a fair lesson when the market punishes the choice.
- **Peak and ending:** signing is the peak; the settlement receipt with realized outcome is the ending. Remove regret without understanding: every line is attributed.

## Juice and feedback moments

- **Compare slider** (level 1): the market-move slider shifts payouts for all four variants at once; reduced motion: table of values; sound: none.
- **Contract stamp** (level 2): the variant badge stamps onto the contract card at signing; reduced motion: badge swap; sound: a stamp, opt-in.
- **Delivery gate** (level 1): the moisture reading lands against the threshold with the options beside it; reduced motion: same; sound: none.
- **Settlement receipt** (level 3): price basis, fee and shortfall lines reveal down to net; reduced motion: full receipt; sound: none.

## Open questions

- Are four variants teachable at once, or should min-price unlock after two settlement cycles?
- Does the shortfall buyback read as fair when it is first encountered?
- Is a floor's cost clearer as a fee or as capped upside in the compare?

## Acceptance criteria

- [ ] All four variants are visible with a plain-language formula before signing.
- [ ] Fees for the chosen variant are disclosed at signing and on the receipt.
- [ ] The compare view shows outcomes if the market rises and if it falls.
- [ ] A moisture-failing delivery is repriced or rejected at the gate, with a fix option.
- [ ] A shortfall posts a real buyback payable and is visible on the contract and receipt.
- [ ] The final settled price matches the signed variant's formula.
- [ ] The player cannot set a contract price.
- [ ] The result appears in the journal and inbox and links to the contract and receipt.
- [ ] No raw tool name, variant code or JSON appears on the offer card; variants read as words with their formula.
- [ ] Quantity and slider values are bounded, unit-labelled and defaulted; an unpublished fee is shown as missing and blocks signing.
- [ ] The signing confirm shows fee, formula, shortfall penalty and rise/fall outcomes before the contract exists.
- [ ] Sign and settle each end on an in-dialog receipt, and a test names the formula: the settled price equals the signed variant's formula at the realized market values.
- [ ] The signing dialog is axe-clean, has no horizontal overflow at 360 px, and variant selection works as a keyboard radio group.

## Core dependencies (out of scope)

- Premium basis points, minimum-price fees, shortfall penalties and moisture gates are calibrated finance values.
- Futures/spot price paths and basis formation come from the market system.
- Which variants a buyer offers is catalog truth.
