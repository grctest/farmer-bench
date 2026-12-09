# Seed and varieties - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-07-seed-and-varieties.md` against the current FarmBench dashboard.

## Verdict

Partially supported - seed can be ordered and planted, and variety ranking and population guides are readable as inbox text, but there is no variety comparison table, population dial or seed-lot picker in the planting flow.

## What the prompt asks for

- Make the seed shelf a real catalog: many crops, several varieties per crop, each with published traits and price.
- Let the player compare varieties for a specific field using the published ranking and their own history.
- Make population a first-class choice with a recommended band, a seed cost, and a visible effect on the planted stand.
- Bind every planting order to a specific seed lot with a crop identity, so the wrong bag cannot silently plant the right field.
- Close the loop with a variety performance report at harvest.
- Guided Farm: `Seeds` card in the Shop, `Choose variety` step in the planting wizard, `Seed lot` picker with crop badges, variety report card after harvest.
- Manual: `More tools` -> `Inputs` -> `Buy seed`, a planting work-order form with crop, variety, population and lot, and a seed inventory panel.
- AI cockpit: a planting timeline with variety, population and lot identity.
- Comparison table, population dial, lot picker with disabled reasons, planting review, empty states, warnings and specific failures.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Browse seed varieties with traits and price | partial | partial | no | `shop-dialog.tsx` Seeds tab lists products by name/category/id only; `get_variety_ranking` (`w3-read-tools.ts`) is a read tool whose text lands in the inbox |
| Compare varieties side by side for a field | no | no | no | No comparison component; ranking output is unstructured inbox text |
| Set population with a recommended band and cost | partial | partial | partial | `plant_field` accepts `seed_units`; `action-catalog.ts` suggests units from acres x catalog seed rate; `get_seed_population_guide` is a read tool but no dial or band UI exists |
| Pick a seed lot with crop identity | partial | partial | partial | The lot id is a plain text/select input derived from `entityOptions` (`entity-options.ts`); the Records dialog lists lot ids, but no crop badge or wrong-crop reason is shown |
| Plant with variety and population review | partial | partial | partial | `plant_field` is a single flat `ActionDialog`; there is no `Choose variety` step or review card |
| Variety performance report at harvest | no | no | no | No season report in Guided Farm; `RunDetail.tsx` shows the final score only |
| Seed inventory by lot | partial | partial | no | `holdings-card.tsx` aggregates inventory by product and unit, hiding lot identity and quantity left |
| AI planting timeline | no | no | no | `AIScreen.tsx` logs only; `RunDetail.tsx` transcript lists tool names and codes |

## Gaps

- `src/_astro/src/components/forms/schema-form.tsx` renders the lot field as a generic entity picker with no crop identity, quantity left, price or disabled reason.
- `src/_astro/src/game/action-catalog.ts` has one `plant` action; the wizard steps (`crop -> variety -> population -> lot -> review`) do not exist.
- `src/_astro/src/components/game/shop-dialog.tsx` cannot show variety traits, maturity or price; the seeds tab is only a name filter.
- `get_variety_ranking` and `get_seed_population_guide` are read-only tools that dump text into `inbox-card.tsx`; nothing parses them into a table or a dial.
- `src/_astro/src/game/view-model.ts` and `selected-entity.tsx` show the field's crop but not the variety, stand or emerged population.
- There is no harvest variety report, no `Plant again` shortcut and no comparison with field history.
- The AI cockpit has no structured planting decisions.

## Proposed UX

- **Seed shelf (Shop > Seeds):** cards grouped by crop with variety name, price per unit, days to maturity, catalog trait chips and a `Compare` button. A crop filter row sits above the list.
- **Comparison table:** rows for maturity, price, seed cost per acre at the recommended population, published traits and the ranking for the selected field. Up to three varieties; keyboard-navigable with row headers.
- **Population dial (planting wizard):** seeds per acre with a recommended band, `Low - thin stand` and `High - more seed cost` ends, and a live seed-cost readout. Out-of-band values show a warning, not a block.
- **Lot picker:** lot id, crop badge, quantity left, price and the reason a row is disabled (`wrong crop`, `no quantity`). Only matching lots are enabled.
- **Planting review:** field, crop, variety, population, lot, acres, seed needed and total cost before `Plant`.
- **Variety report (after harvest):** one card per variety with yield, grade and a plain note against the field's history, plus `Plant again`.
- **Empty state:** `No corn seed in inventory` with `Order seed`.
- **Warnings:** `Population below the recommended band - thin stand risk`, `This lot is sunflower, not sunflower flowers`, `This variety is late for the planting window`.
- **Failure copy:** `No seed lot matches this crop` offers the seed shop filtered to the crop; `Not enough seed in this lot (120 of 400 units)` offers another lot or an order; a rejected planting consumes no seed and posts no cash.
- **AI cockpit:** a planting timeline with variety, population and lot identity and the ranking the model read.

## Data and server needs

- The crop projection in `observation.ts` already carries crop id, name, category, seed rate, days to maturity and stand life. Add variety-level entries (variety id, traits, price, ranking) or a separate `varieties` block in `TurnContext`.
- Expose seed lots with crop identity, quantity left and price - either as raw lots alongside the aggregated inventory or as a dedicated `seedLots` projection.
- Extend `PreviewResult.details` for `plant_field`: seed units, cost, expected stand, population band status and lot consumed.
- Parse `get_variety_ranking` and `get_seed_population_guide` into structured data, or add typed projections for them.
- Harvest variety report data from the run report (yield, grade, field history).
- `action-catalog.ts` needs a multi-step planting flow and `suggestions.ts` a `Plant corn - window Day 90-125` rule.

## Accessibility

- Crop and variety identity is always text; badges are not colour-only.
- Population shows the number, the unit and the recommended band in words.
- The comparison table is keyboard-navigable with row headers.
- Reduced motion keeps stand-count updates instant.
- Long seed lists are searchable by crop and variety.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can compare varieties on price and traits and explain why one suits the field better.
- [ ] Population changes visibly affect seed cost and the expected stand before planting.
- [ ] A wrong-crop lot cannot be planted, with a clear reason.
- [ ] The planting order names the exact lot it consumed.
- [ ] The variety report compares the result with the field's history.
- [ ] Cash and seed inventory move exactly once per order and per planting.

## Core dependencies (out of scope)

- Variety catalog traits, ranking, population response and yield effect are engine-owned.
- Whether population fully persists into the crop stand is an engine guarantee; the UI must not claim a stand it cannot show.
- Seed SKU coverage and the realism tables behind prices are catalog data.
- Saved-seed and relicensing rules are engine rules where they exist.
