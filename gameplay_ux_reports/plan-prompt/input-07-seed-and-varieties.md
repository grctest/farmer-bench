# Seed and varieties - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-07-seed-and-varieties.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine and catalog carry real varieties with maturity, cold and drought traits, a field ranking, seed-lot identity and a population band, but the game shows only crop-level cards and a unitless population bar: there is no variety comparison, no lot picker, no population dial and no variety report.

## What the prompt asks for

- Make the seed shelf a real catalog: many crops, several varieties per crop, each with traits and price.
- Let the player compare varieties for a specific field using the published ranking and their own history.
- Make population a first-class choice with a recommended band, a seed cost and a visible effect on the planted stand.
- Bind every planting order to a specific seed lot with a crop identity, so the wrong bag cannot silently plant the right field.
- Close the loop with a variety performance report at harvest and a `Plant again` action.
- Guided Farm: `Seeds` card, `Choose variety` wizard step, `Seed lot` picker with crop badges, variety report card.
- Manual: `More tools` -> `Inputs` -> `Buy seed`; planting form with crop, variety, population and lot; seed inventory panel.
- AI cockpit: a planting timeline with the variety, population and lot identity the model chose and why.
- Warnings: `Population below the recommended band - thin stand risk`, `This lot is sunflower, not sunflower flowers`, `This variety is late for the planting window`.
- Refusals: no matching lot, insufficient lot quantity, wrong-crop lot, closed planting window - none of which consume seed or post cash.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Seed shelf with varieties and traits | partial | partial | no | Crop-level cards show maturity, seed rate and stand life (`crop-desk.tsx:211-250`, `864-913`); the Shop's Seeds tab is a flat product list with no variety (`shop-dialog.tsx:64-73, 149-190`); engine varieties at `varieties.ts:30-186` |
| Compare varieties and rank for a field | no | partial | no | `get_variety_ranking` read tool (`observe.ts:1582-1695`) and `rankVarietiesCanonical` (`varieties.ts:279-327`); no dashboard surface calls it |
| Population as a first-class choice | partial | partial | no | `seed_units` is a required planting input with a `Use suggested` value (`action-catalog.ts:1317-1368`); the gauge multiplies catalog rate by acres (`crop-desk.tsx:279-307, 469-504`) |
| Recommended population band and warning | no | partial | no | Engine band and `population_out_of_band` warning (`registry-work-order-planting.ts:1039-1048, 1382`); no client band display |
| Bind an order to one seed lot | partial | partial | no | `seedLotId` is a fallback arg (`input-schema-fallbacks.json` plant_field list) and consumption pins the lot (`registry-work-order-planting.ts:390-460`); the guided form never offers it |
| Lot picker with crop identity and disabled reasons | no | no | no | No lot picker component; lots are a flat inventory record list |
| Wrong-crop lot refused with a reason | no | partial | no | A named lot short-circuits the crop/variety matching in `resolveSeedInventory` (`registry-work-order-planting.ts:424-432`); the engine seed-chain gate returns `SEED_CHAIN_REQUIRED` (`varieties.ts:334-358`) |
| Variety report at harvest | no | no | no | Harvest lots carry `varietyId` (`crop-completion-harvest.ts:1293-1302`, `crop-haul.ts:633`); the field performance table shows no variety column (`crop-desk.tsx:653-696`) |
| AI planting timeline with variety, population and lot | no | no | no | Trace groups tool names by domain (`decision-trace.ts:187-210`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- Variety is invisible in the game: `VARIETIES` and the catalog variety file exist (`varieties.ts:30-186`, `catalog/varieties.ts:22-70`), but no screen lists a variety, its traits or its price.
- The ranking is unreachable: `get_variety_ranking` (`observe.ts:1582-1695`) is a tool-index entry only, and `rankedVarieties` returned by a planting call (`registry-work-order-planting.ts:1685-1692`) is buried in raw result data.
- The population gauge is not a population: `input-plan`-style rate × acres gives total seed (`crop-desk.tsx:289-303`) and the bar's maximum is simply the largest crop row (`304-307`), so it has no band, no per-acre meaning and always looks nearly full for the biggest crop. The label even strips `/ac` from the unit (`491-495`).
- The planting form never offers `seedLotId`, `variety` or `targetPopulation`, because they are neither required nor declared extras (`action-catalog.ts:44-52`; `deriveInputs` `1157-1186`); they live only in Manual's full schema and the Expert JSON editor (`action-dialog.tsx:200-210`).
- The band warning is a machine string `population_out_of_band:...` in the tool result (`registry-work-order-planting.ts:1042-1048`) and is not translated by `explainCode` (`language.ts:32-38`).
- `SEED_LICENSE_REQUIRED` and `SEED_CHAIN_REQUIRED` have no plain-language text in the dashboard code map (`language.ts:3-30`).
- A named seed lot bypasses the crop/variety match, so the review must show the lot's crop before confirm; today the review is the generic dry-run banner.
- No lot quantity is shown against the seed needed, so the "lot cannot cover this field" error arrives after submit.
- No variety report exists even though harvest lots persist `varietyId`; the field performance table stops at product, quantity, grade and moisture (`crop-desk.tsx:627-695`).
- The Shop seeds tab does not separate seed from other products for search, and `Order` sends only `productId` (`shop-dialog.tsx:170-181`) - no quantity, variety, saved-seed or germination options that `order_input` accepts (`registry/inputs.ts:187-400`).

## Proposed UX

- **Seed shelf (Shop > Seeds)**: crop chips, then variety cards per crop - `Corn 95 RM · $98/ac · 95 d · cold 0.70 · drought 0.50`, `Corn 105 RM · $105/ac · 105 d`, each with `Compare` and `Buy`. Quantity stepper with unit and total.
- **Compare sheet**: up to three varieties as columns with rows for maturity, seed cost per acre, cold tolerance, drought tolerance, disease resistance, expected yield factor for the selected field, and a one-sentence ranking note. Estimate values are labelled.
- **Planting wizard, `Variety & population` step**: variety radio list (ranked, with the field's soil multiplier noted), a population dial in seeds/acre with the recommended band shaded, `Low - thin stand` and `High - more seed cost` ends, and a live readout `Seeds needed 480,000 · Lot has 520,000 · Seed cost $3,920`.
- **Lot picker**: rows `LOT-12 · Corn · 520,000 seeds · $3,900`, with matching lots enabled and others disabled with `Wrong crop (sunflower)` or `No quantity left`. The lot's crop is echoed in the review.
- **Planting review**: field, crop, variety, population, lot, acres, seed needed, seed cost, expected stand and any band warning in words, plus `This variety matures after your first frost estimate` when late.
- **Stand card**: `Emerged 31,200 plants/ac vs target 32,000` and the variety's maturity progress, reusing the existing stand card (`field-stand-card.tsx:180-240`).
- **Variety report at harvest**: per variety, yield and grade against the field's own history with `Plant again` prefilling variety and population.
- **Primary flow**: open the planting window from the field card -> browse corn varieties -> compare three -> choose one -> set population within the band -> pick a matching lot -> review -> plant -> watch the stand -> read the variety report.

## Data and server needs

- Project the variety catalog and engine trait list into `TurnContext` (or expose the existing `get_variety_ranking` result through a desk) with id, crop, maturity, traits, price and availability.
- Include `rankedVarieties` from the planting tool in a typed preview rather than raw result data (`registry-work-order-planting.ts:1685-1692`).
- Project seed inventory as typed lots: lot id, product, variety, crop, quantity, unit, value and germination metadata; the frontend currently guesses lots from products and records (`input-plan.ts:455-549`).
- Project the population band (`seedPopulationBandFor`, `registry-work-order-planting.ts:1039-1048`) and the expected stand into the field/crop view.
- Translate `population_out_of_band`, `SEED_LICENSE_REQUIRED`, `SEED_CHAIN_REQUIRED` and lot mismatch codes into player sentences (`language.ts:3-38`).
- Carry `varietyId` from the harvest lot into the saleable-lot view or the field performance projection (`protocol.ts:650-688`; `crop-completion-harvest.ts:1293-1302`).
- For the AI trace, expose the variety, population and seed lot arguments plus the ranking the model read (`decision-trace.ts:97-138`).

## Accessibility

- Crop and variety identity is always text; badges are never colour-only.
- Population shows the number, the unit (`seeds/ac`) and the band in words, with the dial also a numeric input.
- The comparison table is keyboard navigable with column headers and row scopes.
- Reduced motion: stand counters update instantly, with no field animation required (`global.css:216-230`).
- Long lists are searchable by crop and variety, and disabled lot rows expose the reason as text, not a tooltip only.
- The stand card's numbers use tabular figures and thousands separators.

## Player mental model and learnability

- **Prerequisites:** the student knows which crop they intend to plant and that seed arrives in lots with a quantity.
- **Likely misconception:** any bag of the right crop will do, and more seed is always better; the lot picker must bind crop identity and quantity, and the dial must show the thin-stand and extra-cost ends.
- **First success:** compare two corn varieties, set a population inside the band and see the seed cost and expected stand update before planting.
- **Teaching order:** browse and compare varieties -> set population -> pick the lot -> review -> plant -> read the variety report.
- **Safe practice:** the comparison sheet and the dial change nothing until the planting order is confirmed.

## Usability risks

- **Planting the wrong lot** - prevention: only matching lots are enabled and disabled rows say why; recovery: the review names crop, variety and lot before confirmation, since a named lot bypasses the engine's crop match (`registry-work-order-planting.ts:424-432`).
- **Buying seed the chosen lot cannot cover** - prevention: the dial shows units needed against lot quantity; recovery: the error offers another lot or a seed order.
- **Reading an out-of-band population as fine** - prevention: the dial labels both ends and warns outside the band; recovery: the review repeats the warning with the cost.
- **Trust risk: the ranking looks authoritative** - prevention: the ranking is labelled an estimate with its basis (remaining GDD and frost risk) and the field's soil multiplier is shown; recovery: the variety report later shows what actually happened.

## Emotional experience and pacing

- **Before:** the planting window is open and the choice feels real.
- **During:** comparing and dial-twisting - the feeling of setting up a stand.
- **After:** ownership when the stand emerges and the variety's maturity progresses.
- **Peak and ending:** the planting review is the peak of commitment; the variety report is the ending that judges the choice. Remove the feeling that seed is an anonymous bag.

## Juice and feedback moments

- **Population dial moves** (level 1): the seed-cost readout and expected stand update live; reduced motion: same values without easing; sound: none.
- **Lot selected** (level 1): the crop badge confirms and the review line updates; reduced motion: same; sound: none.
- **Stand emerges** (level 3, milestone): the field shows the emerged population against target; reduced motion: a stand count card instead of field animation; sound: none.
- **Variety report** (level 2): the result card settles beside the field's history; reduced motion: final values; sound: none.

## Open questions

- Should the ranking for a field be explained in one sentence, or left as a score the student learns to trust?
- Is population better taught as seeds per acre or as expected plants per acre?
- How should the variety report handle a field with only one season of history?
- Does a three-variety comparison sheet fit a small screen, or should it collapse to two?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can compare varieties on price and traits and explain why one suits the field.
- [ ] Population changes visibly affect seed cost and expected stand before planting.
- [ ] A wrong-crop lot cannot be planted, with a clear reason.
- [ ] The planting order names the exact lot it consumed.
- [ ] The variety report compares the result with the field's history.
- [ ] Cash and seed inventory move exactly once per order and per planting.

## Core dependencies (out of scope)

- The variety traits, ranking, population response and yield effect are engine-owned (`varieties.ts:279-327`; `registry-work-order-planting.ts:720-790`).
- Whether population fully persists into the crop stand is an engine guarantee; the UI must not claim a stand it cannot show.
- Seed SKU coverage and the realism tables behind prices are catalog data.
- Saved-seed and relicensing rules are engine rules where they exist (`input-market.ts:513-530`; `varieties.ts:334-358`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - variety chooser
- **Still open** (this report's own Gaps):
  - Variety is invisible in the game: `VARIETIES` and the catalog variety file exist (`varieties.ts:30-186`, `catalog/varieties.ts:22-70`), but no screen lists a variety, its traits or its price. - _likely addressed - verify_ (wave: "variety chooser")
  - The ranking is unreachable: `get_variety_ranking` (`observe.ts:1582-1695`) is a tool-index entry only, and `rankedVarieties` returned by a planting call (`registry-work-order-planting.ts:1685-1692`) is buried in raw result data. - _likely addressed - verify_ (wave: "variety chooser")
  - The population gauge is not a population: `input-plan`-style rate × acres gives total seed (`crop-desk.tsx:289-303`) and the bar's maximum is simply the largest crop row (`304-307`), so it has no band, no per-acre meaning and always looks nearly full for the biggest crop. The label even strips `/ac` from the unit (`491-495`). - still open
  - The planting form never offers `seedLotId`, `variety` or `targetPopulation`, because they are neither required nor declared extras (`action-catalog.ts:44-52`; `deriveInputs` `1157-1186`); they live only in Manual's full schema and the Expert JSON editor (`action-dialog.tsx:200-210`). - _likely addressed - verify_ (wave: "variety chooser")
  - The band warning is a machine string `population_out_of_band:...` in the tool result (`registry-work-order-planting.ts:1042-1048`) and is not translated by `explainCode` (`language.ts:32-38`). - still open
  - `SEED_LICENSE_REQUIRED` and `SEED_CHAIN_REQUIRED` have no plain-language text in the dashboard code map (`language.ts:3-30`). - still open
  - A named seed lot bypasses the crop/variety match, so the review must show the lot's crop before confirm; today the review is the generic dry-run banner. - _likely addressed - verify_ (wave: "variety chooser")
  - No lot quantity is shown against the seed needed, so the "lot cannot cover this field" error arrives after submit. - still open
  - No variety report exists even though harvest lots persist `varietyId`; the field performance table stops at product, quantity, grade and moisture (`crop-desk.tsx:627-695`). - _likely addressed - verify_ (wave: "variety chooser")
  - The Shop seeds tab does not separate seed from other products for search, and `Order` sends only `productId` (`shop-dialog.tsx:170-181`) - no quantity, variety, saved-seed or germination options that `order_input` accepts (`registry/inputs.ts:187-400`). - _likely addressed - verify_ (wave: "variety chooser")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
