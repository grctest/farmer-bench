# Seed and varieties - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/input-07-seed-and-varieties.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the crop desk still publishes a real per-crop variety table (now with the seed needed for the planted acres beside each crop) and the plant form accepts variety, seed lot and a population factor, but the dashboard itself still says the lot picker and variety performance are "Not published", the field-specific ranking exists only as an engine read tool (`get_variety_ranking`), and population remains a raw 0.5-1.5 multiplier with no recommended band, seed cost or expected stand readout. Since the previous report the variety section gained a per-crop `Seed needed for N ac` line, but the lot picker, the pre-commit band warning, the variety report and the compare/select flow are unchanged: none of the old gaps closed.

## What the prompt asks for

- Make the seed shelf a real catalog: many crops, several varieties each, with the traits and prices the catalog publishes.
- Let the player compare varieties for a specific field using the published ranking and their own history.
- Make population a first-class choice with a recommended band, a seed cost and a visible effect on the planted stand.
- Bind every planting order to a specific seed lot with a crop identity, so a sunflower lot cannot silently plant a corn field.
- Close the loop with a variety performance report at harvest.
- Guided Farm: `Seeds` card in the Shop, `Choose variety` in the planting wizard, a `Seed lot` picker with crop badges, and a variety report card.
- Manual: `More tools` -> `Inputs` -> `Buy seed`, a planting work-order form with crop, variety, population and lot, and a seed inventory panel.
- AI cockpit: a planting timeline naming the variety, population and lot the model chose and why.
- Feedback: pre-commit seed cost, units, expected population and band warnings; inventory and cash once; stand emergence; a harvest comparison with `Plant again`.
- Failure states: no matching lot, short lot, wrong crop, closed window - each specific, non-destructive, and offering the next step.
- Honesty: the ranking is a suitability rank, the expected stand is an estimate until emergence, and population is unit-labelled and bounded.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Variety catalog with traits and price | yes | yes | no | Varieties table per crop with maturity offset, yield potential, disease resistance and seed-cost premium (`crop-desk.tsx:1086-1177`), built from `varietyCatalog` (`input-plan.ts:934-990`); the catalog itself is engine data (`varieties.ts:188-238`) |
| Seed shelf in the shop | yes | yes | no | `seeds` tab filters products whose category contains seed (`shop-dialog.tsx:225,257-258,273-275`); rows are generic name/price/stock rows with `Order` (`shop-dialog.tsx:69-109`) |
| Seed inventory panel | yes | yes | no | Seed lots with product, quantity, unit, value and expiry (`crop-desk.tsx:1019-1046`); richer seed-production board with purity, isolation, refuge and licence (`seed-production-card.tsx:22-140`) |
| Population as a first-class choice | partial | partial | no | `populationFactor` is a 0.5-1.5 multiplier with a one-line hint (`action-fields.ts:549-557`); the desk shows a population gauge from catalog rate x acres (`crop-desk.tsx:748-776,1047-1082`) |
| Recommended population band | no | no | no | The engine has the band and an out-of-band warning (`registry-work-order-planting.ts:1032-1058,1096-1105`; `seed-populations.ts:223-265`) but no dashboard surface shows it before submit |
| Field-specific variety ranking | no | no | no | `rankVarieties` exists (`varieties.ts:198-238`) and is served by `get_variety_ranking` with soil multiplier (`observe.ts:1583-1690`) but no desk or plan reads the ranking |
| Compare up to three varieties | partial | partial | no | The table lists all rows side by side; there is no select-to-compare, no selection state and no field ranking (`crop-desk.tsx:1116-1177`) |
| Lot picker bound to crop identity | no | partial | no | The desk states it is not published because lots carry no crop/variety binding (`crop-desk.tsx:1181-1185`); the form offers `seedLotId` with `${productId} (${lotId})` labels (`entity-options.ts:331-340`) |
| Planting review with seed needed vs lot quantity | no | partial | no | The review is a generic choice summary plus dry-run outcome (`action-dialog.tsx:470-540`); no seed-needed-versus-lot line, stand estimate or maturity fit is computed |
| Variety performance report at harvest | no | no | no | Season recap reports `Variety performance` as not published, with variety ids and per-variety yields missing (`season-recap.ts:562-567`) |
| AI choice with ranking reason | no | no | partial | The cockpit is a job runner (`AIScreen.tsx:895`); the trace names tool calls and error codes (`decision-trace-panel.tsx:40-160`) |

Legend: yes = the flow exists end to end in that mode; partial = some evidence or a generic form exists but the flow is incomplete; no = not present.

## Gaps

- The variety table is static catalog data with no field context: no suitability rank, no soil or history weighting, and no explanation of which trait drove the number (`crop-desk.tsx:1086-1177`, `input-plan.ts:944-990`).
- The ranking engine is real and field-aware (`get_variety_ranking` applies the soil-class multiplier, `observe.ts:1620-1685`), but it is not projected into the dashboard, so the player never sees it.
- The lot picker is explicitly absent: the desk says seed and harvest lots carry no crop or variety binding (`crop-desk.tsx:1181-1185`). The form's lot list is raw product/lot ids and cannot grey out a wrong-crop lot with a reason (`entity-options.ts:331-340`).
- Population is a multiplier, not seeds per acre: there is no recommended band, no `thin stand risk` or `more seed cost` ends, and no live seed-cost readout in the form (`action-fields.ts:549-557`).
- The engine's out-of-band `population_out_of_band` warning is generated after submission (`registry-work-order-planting.ts:1096-1105`), not before.
- There is no variety report at harvest and no `Plant again`; the recap says per-variety yields are not published (`season-recap.ts:562-567`).
- The planting review does not price the order: seed cost, units, expected stand and maturity fit are not shown together (`action-dialog.tsx:506-540`).
- The shop's seed rows are generic product rows; there are no variety cards grouped by crop or trait chips (`shop-dialog.tsx:69-109,257-258`).
- No tutorial covers comparing varieties or setting population; objectives stop at plant (`tutorial.ts:99-175`).
- (new) The varieties section does pair each crop with `Seed needed for N ac` from the planted acres and catalog rate (`crop-desk.tsx:1099-1114`), but it is a single aggregate number: no cost, no band, no lot quantity and no expected stand.

## Proposed UX

- Rework the Varieties section into a compare surface: crop filter chips, then one row per variety with a checkbox; a sticky compare strip shows up to three columns - maturity, yield potential, disease resistance, seed premium - and the field's rank badge when a field is selected in the desk.
- Pull the ranking from the engine read: `Best for Field 2 - rank 1 of 3, full-season potential retained` with a one-line reason from `rankVarieties` (`varieties.ts:198-238`). Label it `suitability rank from this field's soil and season length`, never a guarantee.
- Replace the population factor with a seeds-per-acre dial in the planting form: recommended band shaded, `Low - thin stand` and `High - more seed cost` end labels, live `Seed cost $X` and `Expected stand ~N plants/ac (estimate)`.
- Add a lot picker that sorts matching lots first, disables others with text reasons (`wrong crop`, `no quantity`), and shows crop badge, quantity left and price per unit. Keep the exact lot in the review line.
- Build the planting review as a compact deal block: field, crop, variety, population, lot, acres, seed needed vs lot quantity, seed cost, expected stand (estimate), maturity fit and any band warning.
- Add a variety line to the harvest report card: yield and grade for the variety versus the field's own history, with `Plant again` prefilling the same variety and population.
- Empty state: `No corn seed in inventory` with `Order seed` opening the shop filtered to corn.
- In the AI cockpit, add variety, population and lot to the planting trace row from the tool arguments.

## Data and server needs

- A lot-to-crop/variety binding on seed and harvest lots, or a projection that carries it; today the desk says it is missing (`crop-desk.tsx:1181-1185`).
- The `get_variety_ranking` result (rank, expected yield factor, reason) in the crop desk slice, or a frontend call path with field context (`observe.ts:1583-1690`).
- The seed population band and the effective seeds per acre in the plant preview (`seed-populations.ts:223-265`).
- Seed needed versus lot quantity and expected stand from the plant tool's preview, not only after commit (`registry-work-order-planting.ts:1032-1105`).
- Per-variety harvest attribution (variety id, yield, grade) for the report card; the recap currently says it is not published (`season-recap.ts:562-567`).

## Accessibility

- Crop and variety identity stay text; the table uses row headers and no colour-only badges (`crop-desk.tsx:1116-1177`).
- Population should show the number, the unit (`seeds/ac`) and the band in words; the dial's ends keep 44 px targets - not yet the case for the multiplier input (`action-fields.ts:549-557`).
- The comparison table is keyboard-navigable with row headers; the compare strip preserves column headers.
- Disabled lots keep their reason in text, tied to the row by `aria-describedby`.
- Reduced motion: stand-count and gauge updates are instant.
- At 360 px the comparison becomes stacked per-variety cards and the wizard fits one column with no horizontal overflow; axe is clean with the wizard open.

## Player mental model and learnability

- **Prerequisites:** the student knows what crop they intend to plant and that seed comes in lots.
- **Likely misconception:** any seed bag of the right crop will do. The lot picker must show `wrong crop` for a sunflower lot on a corn field, and the review must name the exact lot.
- **First success:** compare two corn varieties, move the population dial, and watch seed cost and expected stand update together.
- **Teaching order:** browse and compare, set population, pick the lot, review, then read the variety report at harvest.
- **Safe practice:** comparison and the dial change nothing until the planting order is confirmed; the Review stage is a dry run.

## Usability risks

- **Planting the wrong lot** - prevention: only matching lots are enabled and disabled rows say why; recovery: the review names crop, variety and lot before confirmation.
- **Buying seed the chosen lot cannot cover** - prevention: the dial shows units needed against lot quantity; recovery: the error offers another lot or an order.
- **Reading an out-of-band population as fine** - prevention: band labels and a warning before submit; recovery: the review repeats the warning with the cost.
- **A ranking score read as a guarantee** - prevention: the rank is labelled from soil and season length with its reason; recovery: the harvest report judges it on actual yield and grade.
- **Trust risk: a greyed-out lot with no visible reason** - prevention: disabled lots stay listed with `wrong crop` or `no quantity`; recovery: the row offers the seed shop filtered to the crop.

## Emotional experience and pacing

- **Before:** the planting window is open and the choice feels real.
- **During:** comparison and dial-twisting - the feeling of setting up a stand.
- **After:** ownership when the stand emerges with the variety's maturity progress.
- **Peak and ending:** the planting review is the peak of commitment; the variety report is the ending that judges the choice.
- **Feeling to remove:** the suspicion that the seed bag was interchangeable.

## Juice and feedback moments

- **Population dial moves** (level 1): the seed-cost readout and expected stand update live; reduced motion: values update without easing; sound: none.
- **Lot selected** (level 1): the crop badge confirms and the review line updates; reduced motion: same; sound: none.
- **Stand emerges** (level 3, milestone): the field shows the emerged count with the stand card; reduced motion: a stand count card instead of the field animation; sound: none.

## Open questions

- Should the ranking for a field be explained in one sentence, or left as a score the student learns to trust?
- Is population better taught as seeds per acre or as expected plants per acre?
- How should the variety report handle a field with only one season of history?

## Acceptance criteria

- [ ] A student can compare varieties on price and traits and explain why one suits the field better.
- [ ] Population changes visibly affect seed cost and the expected stand before planting.
- [ ] A wrong-crop lot cannot be planted, with a clear reason in text.
- [ ] The planting order names the exact lot it consumed.
- [ ] The variety report compares the result with the field's history.
- [ ] Cash and seed inventory move exactly once per order and per planting.
- [ ] No raw lot id is the only identity; lots show crop, quantity and price, and the review names the lot in words.
- [ ] Population is bounded, unit-labelled (`seeds/ac`) and defaulted to the band, and the expected stand is labelled an estimate.
- [ ] The review shows seed needed vs lot quantity, cost, expected stand, maturity fit and band warnings together, and planting ends in a receipt.
- [ ] At 360 px the comparison and wizard have no horizontal overflow, targets are 44 px, and axe is clean with the wizard open.

## Core dependencies (out of scope)

- The variety catalog traits, ranking, population response and yield effect are engine-owned (`varieties.ts`, `catalog/varieties.ts`).
- Whether population fully persists into the crop stand is an engine guarantee; the UI must not claim a stand it cannot show.
- Seed SKU coverage and the realism tables behind prices are catalog data.
- Saved-seed and relicensing rules are engine rules where they exist.
