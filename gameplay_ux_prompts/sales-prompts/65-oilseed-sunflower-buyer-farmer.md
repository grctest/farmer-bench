# Oilseed sunflower vs ornamental bunches - gameplay UX prompt

> Adapted from `prompts/sales-prompts/65-oilseed-sunflower-buyer-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Run two sunflower businesses on one farm and never mix them up: pounds of oilseed seed go to the crusher, while pretty bunches go to the florist. Master the units and the outlets, and the farm earns twice from the same golden crop.

## Goals

- Teach units by doing: a lot is measured in pounds for oilseed and in bunches for ornamentals, and the sale screen always names the unit.
- Keep outlets separate: the oil crusher buys pounds of seed; the florist buys ornamental bunches; neither can accept the other's lot.
- Make the price basis visible: a per-pound quote and a per-bunch quote are never shown as if they were the same number.
- Prevent accidental double payment: one lot can only settle through the outlet that matches its product and unit.
- Give the player a clean comparison: the same sunflower field can be grown for seed or for flowers, with different economics.

## Where it appears

- **Guided Farm:** two cards on the farmstead map - "Sunflower Seed" and "Sunflower Flowers" - and a Unit Helper chip wherever a sunflower lot is shown.
- **Manual:** Holdings > Sunflower lot with a unit badge, and More Tools > Markets with the oil crusher and florist channels.
- **AI cockpit:** a sale job view showing the lot's unit, the outlet chosen and any unit-mismatch rejection.

## Core loop

1. **Notice** which sunflower product the field produced (seed in pounds, flowers in bunches).
2. **Check** the lot's unit badge and the matching buyer.
3. **Compare** the per-pound and per-bunch quotes.
4. **Sell** through the matching outlet and see the settlement.
5. **Decide** next season's split between seed and flowers.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View lot | Holdings > Sunflower lot | Lot | Shows product, unit, quantity, grade and stored value |
| Sell oilseed | Markets > Oil crusher > "Sell" | Pound lot, quantity | Posts the per-pound quote, debits the lot |
| Sell ornamental bunches | Markets > Florist > "Sell" | Bunch lot, quantity | Posts the per-bunch quote, debits the lot |
| Compare outlets | Markets > "Compare" | Lot | Shows only outlets that accept the lot's product and unit |
| Plant for seed or flowers | Field planner | Crop variant, acres | Sets the intended product and informs the harvest |
| Pick outlet | Markets > outlet list | Only outlets that accept the lot's product and unit are enabled; the rest are disabled with "takes bunches, this lot is in pounds" | Preselects the matching outlet |
| Set quantity | Sale dialog > Quantity | Whole units in the lot's own unit (lb or bunches), 1 to the lot, default the lot | Net recomputes from the per-unit quote |

## Screens and panels

- **Two product cards:** "Sunflower Seed - sold by the pound to the oil crusher" and "Sunflower Flowers - sold by the bunch to the florist", each with current inventory and today's quote.
- **Lot row:** product name, unit chip (lb or bunches), quantity, grade and a one-line "best outlet" hint.
- **Sale dialog:** the unit named in the header ("You are selling 1,200 lb"), the per-unit quote, quantity and net.
- **Unit mismatch card:** "This is an oilseed lot measured in pounds. The florist buys bunches - try the oil crusher." with a redirect button.
- **Price basis note:** a tooltip explaining why a per-pound and a per-bunch price cannot be compared directly.
- **Empty state:** "No sunflower lots yet. Plant sunflower and choose a seed or flower cut plan."

## Feedback and consequences

1. **Before commitment:** the unit, the quote basis, the outlet and the net.
2. **After commitment:** journal line ("Sold 1,200 lb oilseed sunflower at $0.25/lb - $300.00"), the lot debit and the updated buyer.
3. **Warnings:** "This outlet doesn't take your lot's unit", "The per-pound quote is not the per-bunch quote", "Storage weight may have changed the lot quantity".
4. **Never hide:** the unit, the price basis or the reason an outlet refused the lot.
5. **In-dialog receipt:** the sale dialog keeps the settlement - "1,200 lb at $0.25/lb = $300.00" - plus the outlet and the lot's remaining balance, with "Sell another" and "Done".
6. **The deal before commitment:** Review names the unit twice (header and money line), the per-unit quote and the net; the other outlet's price appears only as a labelled comparison ("not comparable - different unit").

## Progression and unlocks

- **New player:** the seed path is available first; the ornamental channel unlocks after the first flower harvest.
- **Mid game:** the compare view and a unit-helper tutorial card unlock.
- **Later:** forward oilseed contracts and florist standing turn the simple split into a marketing decision.

## Failure and recovery

- "Unit mismatch: this lot is in pounds, the florist buys bunches. Nothing was sold." -> button "Sell to the oil crusher".
- "There is no oil crusher in this town yet." -> button "Find another buyer".
- "This lot is already sold." -> button "Choose another lot".
- The lot stays in holdings after any refusal, and the attempted outlet is recorded in the journal.

## Workers and automation

- Harvesting, hauling to the crusher and bunching for the florist are separate work orders with separate equipment.
- The crew panel shows which crew is assigned to which product line.
- AI mode: the cockpit shows the lot unit and outlet the model chose, and flags any cross-channel attempt.

## Accessibility and comfort

- The unit is always spelled out ("pounds", "bunches"), never only a symbol.
- Keyboard path from Holdings -> lot -> compare -> sale dialog.
- Unit mismatch uses an icon and text, not color alone.
- Numbers use tabular figures and thousands separators.
- A short glossary explains "oilseed", "bunch" and "test weight" in plain language.
- At 360 px the lot row keeps its unit chip on the first line and the sale dialog stacks quote and net; no horizontal overflow, and outlet rows and the quantity stepper keep 44 px targets.
- Axe is clean of serious/critical findings on the lot view and sale dialog, and the accessible name of each quote includes its unit ("$0.25 per pound"), matching the visible text.

## Player mental model and learnability

- **Prerequisites:** the student can read a lot row with a product name and quantity, and knows a buyer takes a specific product.
- **Likely misconception:** a sunflower is a sunflower. Oilseed is sold in pounds to the crusher and ornamentals in bunches to the florist, so the lot row must lead with the unit chip, not the crop name.
- **First success:** sell one oilseed lot by the pound to the crusher, then one ornamental bunch lot to the florist, and see both settlements.
- **Teaching order:** read the two product cards, check the unit chip, compare matching outlets, sell, then plan next season's split.
- **Safe practice:** the seed path opens first, so the student masters one unit before the ornamental channel unlocks.

## Usability risks

- **Sending a pound lot to the florist** - prevention: the compare view lists only outlets matching product and unit; recovery: the mismatch card offers "Sell to the oil crusher".
- **Comparing a per-pound price with a per-bunch price** - prevention: the price basis note sits beside every quote; recovery: each sale header names its unit.
- **Double-paying a lot through two outlets** - prevention: a sold lot is marked and removed from both channels; recovery: a refused attempt shows the existing settlement.
- **Forgetting which product the field grew** - prevention: the lot row's product name and unit chip; recovery: the field card shows the intended cut plan.
- **A per-bunch quote shown next to a per-pound lot without its unit** - prevention: every quote carries its basis ($/lb or $/bunch) and the mismatch card shows both units side by side; recovery: the redirect button reopens the sale at the matching outlet.
- **The lot's pounds read as bushels after storage** - prevention: the lot row shows the unit chip and "weight may have changed in storage" when it applies; recovery: the sale preview re-reads the lot quantity before commitment.

## Emotional experience and pacing

- **Before:** curiosity about how one crop becomes two businesses.
- **During:** careful unit-checking, with a satisfying "aha" at the two outlets.
- **After:** confidence in units; mild annoyance if a wrong outlet is tried.
- **Peak and ending:** the first correct outlet match is the peak; the two product cards updating with inventory and quotes are the ending. Remove the confusion of two prices on one crop.

## Juice and feedback moments

- **Unit chip** (level 1): the lb or bunches chip is always visible on the lot row and sale header; reduced motion: same; sound: none.
- **Outlet match** (level 2): the matching buyer lights up when a lot is selected; reduced motion: instant highlight; sound: none.
- **Unit mismatch** (level 1): the mismatch card shows the lot's unit and the buyer's unit side by side; reduced motion: same; sound: none.
- **Settlement** (level 2): the per-unit quote and net count out; reduced motion: final net; sound: none.

## Open questions

- Do students learn units better from a mistake or from an always-visible chip?
- Should the game ever allow a negotiated bundle price across both products?
- Is a per-pound quote meaningful without a test-weight refresher at the moment of sale?

## Acceptance criteria

- [ ] A student can tell an oilseed lot from an ornamental lot by the unit and product name alone.
- [ ] The sale dialog always names the unit and the price basis.
- [ ] An outlet that cannot accept the lot's unit refuses it with a redirect, and no cash moves.
- [ ] A lot cannot be paid twice through two outlets.
- [ ] Each product card shows inventory, quote and the matching buyer.
- [ ] The settlement appears in the journal/inbox and can be inspected from the lot.
- [ ] A failed sale leaves the lot unchanged.
- [ ] No raw tool name, JSON or product id appears on the lot row or sale dialog; the product and unit are words.
- [ ] Every quote is unit-labelled ($/lb or $/bunch) and the quantity is bounded by the lot in its own unit.
- [ ] The matching outlet is preselected from the lot's product and unit, and mismatched outlets are disabled with a visible reason.
- [ ] The sale ends in an in-dialog receipt naming the unit, the quote basis and the net, with the remaining lot balance.
- [ ] A 360 px render of the lot view and sale dialog has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- The oilseed bushel test weight, pound-per-bushel conversion and the per-pound base price are catalog/engine truth.
- Whether an oil-crusher channel and an ornamental sunflower product exist is catalog wiring; the UI shows only real outlets.
- Grade tables per product are engine/catalog truth.
- Lot unit persistence and sale-precision rules are engine rules.
