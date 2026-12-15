# Seed and varieties - gameplay UX prompt

> Adapted from `prompts/plan-prompt/input-07-seed-and-varieties.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Two seed bags look almost the same, but one of them was bred for your field and your season. You learn to read the tag, match the variety to the ground, and set the population like a dial - and the stand that comes up is yours.

## Goals

- Make the seed shelf a real catalog: many crops, several varieties per crop, each with the traits and price the catalog publishes.
- Let the player compare varieties for a specific field using the published ranking and their own history.
- Make population a first-class choice with a recommended band, a seed cost, and a visible effect on the planted stand.
- Bind every planting order to a specific seed lot with a crop identity, so the wrong bag cannot silently plant the right field.
- Close the loop with a variety performance report at harvest.

## Where it appears

- **Guided Farm:** `Seeds` card in the Shop; `Choose variety` step in the planting wizard; a `Seed lot` picker with crop badges; a variety report card after harvest.
- **Manual:** `More tools` -> `Inputs` -> `Buy seed`; planting work-order form with crop, variety, population and lot; seed inventory panel.
- **AI cockpit:** a planting timeline with the variety, population and lot identity the model chose and why.

## Core loop

1. **Notice** - the planting window opens on the field card: `Plant corn - window Day 90-125`.
2. **Browse** - the seed shelf is filtered to corn: three varieties with price, maturity and traits.
3. **Compare** - a comparison table puts the varieties side by side, ranked for this field's soil and history.
4. **Choose** - pick a variety and a population; the dial shows seeds per acre, the seed cost and the expected stand.
5. **Bind** - the lot picker lists only corn lots with quantity left; a sunflower lot is greyed out with `wrong crop`.
6. **Plant** - review crop, variety, population, lot and cost; confirm.
7. **Report** - at harvest the variety card shows yield and grade against the field's history.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse seeds | Shop > Seeds | Crop filter | Catalog list with varieties and prices |
| Compare varieties | Seed shelf -> Compare | Up to 3 varieties | Side-by-side traits, price, suitability rank |
| Set population | Planting wizard | Seeds/acre | Recomputes seed needed, cost and expected stand |
| Pick lot | Planting wizard | Lot | Binds the order to one lot with a crop identity |
| Plant | Planting wizard | Field, crop, variety, population, lot | Queues the planting work order |
| View variety report | Harvest report | Season | Yield and grade versus field history |
| Reorder seed | Seed shelf row | Quantity | Creates a purchase order |

- Population is a bounded stepper/slider (whole seeds/acre, default at the recommended band midpoint, unit chip) that clamps and warns outside the band; the lot picker shows crop, quantity left and price with disabled rows carrying their reason, and the variety is chosen by name rather than an id.

## Screens and panels

- **Seed shelf:** cards grouped by crop, each with variety name, price per unit, days to maturity, the catalog's trait chips and `Compare`.
- **Comparison table:** rows for maturity, price, seed cost per acre at the recommended population, published traits and the ranking for the selected field.
- **Population dial:** seeds per acre with a recommended band, `Low - thin stand` and `High - more seed cost` ends, and a live seed-cost readout.
- **Lot picker:** lot id, crop badge, quantity left, price and the reason a lot is disabled (`wrong crop`, `no quantity`).
- **Planting review:** field, crop, variety, population, lot, acres, seed needed and total cost.
- **Variety report:** a card per variety with yield, grade and a plain note against the field's history.
- **Empty state:** `No corn seed in inventory` with `Order seed`.

## Feedback and consequences

- **Before commitment:** seed cost, total units, expected plant population, and a warning when the population is outside the band.
- **On planting:** seed inventory down, cash down once, a journal line, and a stand appears on the field.
- **During the season:** the stand card shows the emerged population and the variety's maturity progress.
- **At harvest:** the variety report compares yield and grade with the field's own history and offers `Plant again`.
- **Warnings:** `Population below the recommended band - thin stand risk`, `This lot is sunflower, not sunflower flowers`, `This variety is late for the planting window`.
- **In-dialog receipt:** planting ends on a receipt with the field, variety, population, the exact lot, seed used, cost and the stand expected, with `Plant another field` beside `Done`.
- **The deal before the commitment:** the review shows seed needed against lot quantity, seed cost, expected stand, the variety's maturity fit and any band warning in one block; the expected stand is labelled an estimate until emergence.

## Progression and unlocks

- Unlocks with the first planting.
- Tutorial 1: compare two varieties. Tutorial 2: set a population and read the seed cost. Tutorial 3: read the variety report.
- Later layers: a saved favorite variety per field, multi-season comparison, and a `Seed sleuth` badge for matching varieties to fields well.

## Failure and recovery

- `No seed lot matches this crop.` Offers the seed shop filtered to the crop.
- `Not enough seed in this lot (120 of 400 units).` Offers another lot or an order.
- `This lot is a different crop.` Shows the lot's crop and the field's planned crop side by side.
- `The planting window closed on Day 125.` Offers the next crop or field.
- A rejected planting consumes no seed and posts no cash.

## Workers and automation

- Planting runs as a work order with the planter and crew; the plan queue shows seed, hours and fuel on one card.
- The player can save a `corn on B ground` template with variety and population.
- Automation may suggest a variety from the last three seasons' reports, but the player confirms.
- The AI cockpit shows the model's variety and population choice with the ranking it read.

## Accessibility and comfort

- Crop and variety identity is always text; badges are not colour-only.
- Population shows the number, the unit and the recommended band in words.
- The comparison table is keyboard-navigable with row headers.
- Reduced motion keeps the stand-count updates instant.
- Long seed lists are searchable by crop and variety.
- At 360 px the comparison table becomes stacked per-variety cards, the population dial and review fit one column with no horizontal overflow, and the dial's ends keep 44 px targets.
- Axe is clean with the planting wizard open (no serious/critical); the lot picker's disabled rows keep their reason in text, and `Plant` matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student knows what crop they intend to plant and that seed comes in lots.
- **Likely misconception:** any seed bag of the right crop will do. The lot picker must bind crop identity and quantity, and show `wrong crop` for a sunflower lot on a corn field.
- **First success:** compare two corn varieties, set a population and see the seed cost and expected stand update.
- **Teaching order:** browse and compare varieties, set population, pick the lot, review the order, read the variety report.
- **Safe practice:** the comparison table and the population dial change nothing until the planting order is confirmed.

## Usability risks

- **Planting the wrong lot** - prevention: only matching lots are enabled and disabled rows say why; recovery: the review names crop, variety and lot before confirmation.
- **Buying seed the chosen lot cannot cover** - prevention: the population dial shows units needed against lot quantity; recovery: the error offers another lot or an order.
- **Reading a population outside the band as fine** - prevention: the dial labels the `thin stand risk` and `more seed cost` ends and warns outside the band; recovery: the review repeats the warning with the cost.
- **A ranking score read as a guarantee** - prevention: the ranking is labelled a suitability rank from this field's soil and history, with the traits that drove it; recovery: the variety report judges it against actual yield and grade.
- **A greyed-out lot with no visible reason** - prevention: disabled lots stay listed with `wrong crop` or `no quantity` and the matching lots sort first; recovery: the row offers the seed shop filtered to the crop.

## Emotional experience and pacing

- **Before:** the window is open and the choice feels real.
- **During:** comparison and dial-twisting - the feeling of setting up a stand.
- **After:** ownership when the stand emerges with the variety's maturity progress.
- **Peak and ending:** the planting review is the peak of commitment; the variety report is the ending that judges the choice.

## Juice and feedback moments

- **Population dial moves** (level 1): the seed-cost readout and expected stand update live; reduced motion: same values without the dial easing; sound: none.
- **Lot selected** (level 1): the crop badge confirms and the review line updates; reduced motion: same; sound: none.
- **Stand emerges** (level 3): the field shows the emerged population; reduced motion: a stand count card instead of the field animation; sound: none.

## Open questions

- Should the ranking for a field be explained in one sentence, or left as a score the student learns to trust?
- Is population better taught as seeds per acre or as expected plants per acre?
- How should the variety report handle a field with only one season of history?

## Acceptance criteria

- [ ] A student can compare varieties on price and traits and explain why one suits the field better.
- [ ] Population changes visibly affect seed cost and the expected stand before planting.
- [ ] A wrong-crop lot cannot be planted, with a clear reason.
- [ ] The planting order names the exact lot it consumed.
- [ ] The variety report compares the result with the field's history.
- [ ] Cash and seed inventory move exactly once per order and per planting.
- [ ] No raw tool name, JSON or lot id appears as the only identity; lots show crop, quantity and price, and the review names the exact lot in words.
- [ ] Population is bounded, unit-labelled (`seeds/ac`) and defaulted to the band, and the expected stand is labelled an estimate.
- [ ] The review shows seed needed vs lot quantity, cost, expected stand, maturity fit and band warnings together, and planting ends in a receipt.
- [ ] A wrong-crop lot is disabled with its reason in text; a test names that behaviour.
- [ ] At 360 px the comparison table and wizard have no horizontal overflow and axe is clean with the wizard open.

## Core dependencies (out of scope)

- The variety catalog traits, ranking, population response and yield effect are engine-owned.
- Whether population fully persists into the crop stand is an engine guarantee; the UI must not claim a stand it cannot show.
- Seed SKU coverage and the realism tables behind prices are catalog data.
- Saved-seed and relicensing rules are engine rules where they exist.
