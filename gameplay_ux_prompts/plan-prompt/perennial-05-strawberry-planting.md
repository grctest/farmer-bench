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

## Acceptance criteria

- [ ] A student can run a full strawberry cycle - establish, care, harvest, sell - without reading JSON or a tool name.
- [ ] The provisional yield and price are marked wherever they appear.
- [ ] The cost and NAV are shown before establishment.
- [ ] Prune and thin respect the window and once-per-year rules.
- [ ] Harvest mints a graded lot and the sale posts proceeds once.
- [ ] Alerts are actionable and history persists.
- [ ] Removal credits salvage once and clears NAV.

## Core dependencies (out of scope)

- The yield factor curve, biennial strength, grade thresholds and chill requirement are engine math.
- The provisional yield and price are catalog estimates; the UI must not present them as verified.
- NAV basis versus resale is a scoring detail.
- Frost exposure for tender crops comes from the weather and water-rights systems.
