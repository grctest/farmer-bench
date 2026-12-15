# Strawberry planting - gameplay UX prompt

> Adapted from `prompts/plan-prompt/perennial-05-strawberry-planting.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Strawberries are the one perennial you can actually cash in this year: plant in spring, pick in summer, sell before the season turns. That makes them the gateway orchard - the block that teaches you pruning, thinning, grading and a fruit lot while you still get a harvest. The catch: the yield and price are a provisional estimate, and the game tells you so.

## Goals

- Make strawberry the only in-year perennial: one-year bearing, harvestable inside a 365-day run.
- Mark its yield and price as provisional - an "unverified estimate" badge wherever they appear.
- Teach the same care rhythm as the other blocks: dormant prune window (340-60), thin to 90-150%, once each.
- Show 400 chill hours as a modest sleep requirement.
- Run the full chain: establish, care, harvest at grade, mint a fruit lot, sell.
- Keep NAV and removal visible even for a fast crop.

## Where it appears

- **Guided Farm:** Shop > Perennials strawberry profile with a "Fast-bearing" ribbon; a Strawberry block card on the map; prune/thin alerts; a harvest suggestion; a fruit-lot card in the inbox.
- **Manual:** More Tools index > Perennials and > Sales; block and lot pickers; Records directory > Fields > Orchard.
- **AI cockpit:** the model's full in-year cycle - establish, prune, thin, harvest, sell - with the provisional figures flagged.

## Core loop

1. **Establish** the planting on an empty field.
2. **Prune** in the dormant window.
3. **Thin** to the band.
4. **Harvest** when the block matures - this is the run where it works.
5. **Grade** the fruit and mint a lot.
6. **Sell** the lot and reconcile the margin.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View profile | Shop > Perennials | - | 400 chill, year 1, cost, yield, price, windows, provisional badge |
| Establish | Block card > Establish | Field, acres, training | Block and structure; cash posts |
| Prune | Block card > Prune | Block | Window guarded; cost posted |
| Thin | Block card > Thin | Crop load % | Load inside 90-150, once per year |
| Harvest | Block card > Harvest | Block | Fruit at grade; lot minted |
| Sell fruit | Lot card > Sell | Lot, buyer | Proceeds posted |
| Remove | Block card > Remove | - | Structure removed; salvage credited |

- **Control specificity:** acres are a bounded whole number (minimum 1, maximum the field's free acres, default the free acres); crop load is a bounded percent (step 1, default the 90-150 midpoint); the training system is a labelled option set with cost and yield effect beside each.
- **Picker over id:** field, block and fruit lot are picked from the farm's lists with context ("North Plot - 10 ac empty" and "Lot 12 - 8,400 lb - Grade A"), never typed as an id.

## Screens and panels

- **Profile card:** "Strawberry planting - 400 chill hours - bears in year 1 - $6,000/acre - 14,000 lb/acre at 110¢/lb (provisional) - dormant window 340-60 - thin to 90-150%".
- **Provisional badge:** a small "Estimate" chip with a tooltip: "Yield and price are a provisional benchmark, not a verified market."
- **Block card:** age tracker, chill meter, crop-load dial, prune/thin chips, harvest readiness, NAV.
- **Harvest card:** expected pounds, grade mix, lot id and estimated value with the provisional flag carried through.
- **Sale card:** the lot, the buyer, the price and the net.
- **Empty state:** "No strawberry planting. It is the fastest way to learn the orchard tools."

## Feedback and consequences

- **Before establishing:** cost, NAV, and the honest note that this is the only block that can pay this year.
- **Before harvest:** expected yield with the estimate badge and the grade range.
- **After sale:** the ledger line and the season margin.
- **Warnings:** window missed, already pruned or thinned, crop load out of band, cooler full, lien.
- **Provenance:** wherever the yield or price appears, the estimate badge appears with it - never a bare number.
- **In-dialog receipt:** establishing keeps a receipt - acres, training, cash posted, NAV added - with "View block" and "Done"; harvest keeps a receipt with the pounds, grade mix, lot and estimated value carrying the Estimate badge; the sale receipt states the buyer, price and net.
- **Deal visible before commitment:** establish shows cost, cash after and NAV; harvest shows the expected pounds and grade range with the Estimate badge; sale shows the price and net before the player confirms.

## Progression and unlocks

- Unlocks as the first affordable perennial - the orchard tutorial crop.
- Tutorial chain: establish -> prune -> thin -> harvest -> sell.
- Later: more blocks, better training, and the other perennials with long waits.

## Failure and recovery

- "That field is not empty."
- "You need $12,000 more to establish."
- "Pruning is only allowed in the dormant window." -> "Schedule".
- "This block was already thinned this year."
- "Harvest is not ready - the block matures in 6 days." -> "View block".
- "The fruit lot cannot be sold while the lien is active."
- A refused action keeps the block and lot untouched.

## Workers and automation

- Establishment, pruning, thinning and picking bind crews; the crew panel shows the picking peak.
- The foreman can manage the care tasks while the player handles harvest and sale.
- AI mode: the cockpit shows a full in-year cycle, useful for comparing with the player's own.

## Accessibility and comfort

- The "Estimate" badge is text plus icon, with the explanation available by keyboard.
- The window is a calendar band with text.
- The crop-load dial has a numeric field.
- Pounds, grade and money are tabular with units.
- Reduced motion stops the berry animation.
- Keyboard path: block-card actions are Tab-reachable in order, the crop-load dial accepts arrow keys through its numeric field, the Estimate chip is focusable and opens its explanation on Enter, and Escape closes the harvest dialog with focus returning to the card.
- At 360 px the profile, harvest and sale cards stack in one column with no horizontal overflow, action targets are at least 44 px, and the Estimate chip's accessible name includes "estimate" so it passes axe and the name-match check.

## Player mental model and learnability

- **Prerequisites:** the student can read a block card and knows a perennial is normally a multi-year asset.
- **Likely misconception:** "provisional" means the numbers are made up. The Estimate chip explains it is a benchmark, not a verified market, and the harvest card carries the same flag.
- **First success:** establish the planting, prune in the 340-60 window, thin to 90-150%, harvest, and sell one graded lot in the same run.
- **Teaching order:** the profile with the fast-bearing ribbon, establishment, prune and thin, harvest and grade, sale with the margin.
- **Safe practice:** a refused action keeps the block and the lot untouched, so the full chain can be retried.

## Usability risks

- **Reading the provisional yield as guaranteed** - prevention: the Estimate chip travels with every yield and price, never a bare number; recovery: the tooltip explains the benchmark source.
- **Skipping prune or thin because harvest seems close** - prevention: chips show what is still due before harvest; recovery: a missed window is explained with the next step.
- **Thinning outside the band** - prevention: the dial shows 90-150% with band words; recovery: the block card shows the load effect.
- **Selling a lien-pledged lot** - prevention: the lot card shows the lien; recovery: "Release the lien" path is offered.
- **A disabled Harvest with an invisible reason** - prevention: before maturity the button reads "Matures in 6 days" and the date; recovery: "View block" shows the readiness state.
- **The provisional estimate read as a settled price**: prevention: the badge stays on every number, including the sale price, until the buyer's price settles it; recovery: the sale receipt shows the actual net.
- **A harvest read as zero when the grade mix is pending**: prevention: the harvest card says "grading" rather than 0 lb until the lot mints; recovery: the lot card appears with the graded pounds.

## Emotional experience and pacing

- **Before:** excitement - the only orchard that pays this year.
- **During:** busy and hands-on - care tasks then a picking peak.
- **After:** satisfaction at a full cycle with a real sale, tempered by honest provisional numbers.
- **Peak and ending:** the harvest that mints a graded lot is the peak; the sale and margin reconciliation is the ending.

## Juice and feedback moments

- **Harvest** (level 3): the pounds count up to the exact value and the lot card mints with its ID and provisional badge; reduced motion: final values with a highlight; sound: berry patter, opt-in.
- **Sale** (level 2): the proceeds post once and the season margin line settles; reduced motion: static figures; sound: cash register, opt-in.
- **Estimate chip** (level 1): expands to the benchmark explanation on focus; reduced motion: same; sound: none.

## Open questions

- Do students understand "provisional" after one tooltip, or does it need a second touchpoint at the sale?
- Is the prune-and-thin rhythm on a one-year crop useful teaching or just ceremony?
- Should strawberries be the tutorial crop for all perennials, given the long waits of the others?

## Acceptance criteria

- [ ] A student can run a full strawberry cycle - establish, care, harvest, sell - without reading JSON or a tool name.
- [ ] The provisional yield and price are marked wherever they appear.
- [ ] The cost and NAV are shown before establishment.
- [ ] Prune and thin respect the window and once-per-year rules.
- [ ] Harvest mints a graded lot and the sale posts proceeds once.
- [ ] Alerts are actionable and history persists.
- [ ] Removal credits salvage once and clears NAV.
- [ ] No raw tool name, block id or lot id appears on the cards or dialogs; entities are pickers with labels.
- [ ] Acres and crop load are bounded, unit-labelled and defaulted, and the Estimate badge travels with every provisional yield and price, including the harvest value.
- [ ] The deal - cost and NAV at establish, expected pounds at harvest, price and net at sale - is visible before each commitment, and each step ends in an in-dialog receipt.
- [ ] The cards stack at 360 px without horizontal overflow, 44 px targets hold, and the Estimate chip is keyboard-openable and axe-clean with a name that says "estimate".

## Core dependencies (out of scope)

- The yield factor curve, biennial strength, grade thresholds and chill requirement are engine math.
- The provisional yield and price are catalog estimates; the UI must not present them as verified.
- NAV basis versus resale is a scoring detail.
- Frost exposure for tender crops comes from the weather and water-rights systems.
