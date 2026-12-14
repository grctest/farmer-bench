# Variety selection - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/56-variety-selection-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop desk lists crops with seed rate and maturity, seed lots, pH and an emergence card, and Manual can order a variety, rank varieties and relicense seed through specialist tools, but there is no variety comparison, field-fit card, order drawer with refuge, stewardship panel, variety-tagged stand or harvest comparison in Guided Farm, and varieties never enter `TurnContext`.

## What the prompt asks for

- A Seed board on the Crop desk with a field-fit card, a variety comparison table, an Order drawer, a Stewardship panel and suggestion cards.
- Field fit: soil class with its ceiling, compaction, stone risk, lime age, water and the last three crops, each as a labelled chip.
- An honest ranking: maturity and cold-risk trade-offs, explicitly marked as general guidance that does not read the field or the market.
- Market offers shown beside, never merged into, the ranking.
- An order with variety, quantity, deposit, delivery date, refuge line and cost per acre, plus a pending-order list and a refund-previewing cancel.
- Planting that records the variety on the stand and binds a machine and an operator.
- Stewardship from real planted refuge acres, cleanout hours, SKU gate and filed documents - not attestations - plus a relicense path for saved seed.
- The payoff: seed premium, establishment, class and stone effects, yield, grade and settlement reconciled against last year.
- Warnings for short fill, supplier strike, stock cap, refuge shortfall, unlicensed seed and a soil class that caps the variety.
- A full keyboard path, non-colour ranking, units everywhere, compact and text-export table modes, reduced motion and 8th-grade copy with "maturity", "refuge", "cleanout", "GDD" and "seed SKU" explained on first use.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field-fit card (soil, stone, lime, history) | partial | partial | no | `crop-desk.tsx:970-1074` stress chips and rotation history; `field-desk.tsx:160-229` agronomy hints; soil class and stone load are never rendered |
| Variety comparison table | no | partial | no | `get_variety_ranking` read tool `observe.ts:1582-1680`; canonical ranker `engine/varieties.ts:279`; no frontend component |
| General-ranking honesty label | no | no | no | nothing in `src/_astro` marks a ranking as field-agnostic |
| Market offers kept beside the ranking | no | partial | no | Shop seeds tab `shop-dialog.tsx:64-73`; `get_market_prices` is a separate read tool |
| Order seed with variety, quantity, deposit, delivery | partial | yes | partial | `order_input` registry `inputs.ts:158-260`; Shop opens the generic form; variety is a free-text arg |
| Refuge line on the order | partial | partial | no | `inputs.ts:300-340` numeric refuge args; engine gate `input-market.ts:324-390` |
| Pending orders and cancel with refund | no | partial | no | orders live in `context.scheduled`/inventory; no order list component in `src/_astro` |
| Plant with variety identity, machine, operator | partial | yes | partial | plant action `action-catalog.ts:44`; `plant_field` registry `field-work.ts:290-364`; variety args are hidden optional fields |
| Stand card names the variety | no | no | no | `field-stand-card.tsx:161-266` shows emergence and replant only |
| Stewardship panel (refuge planted, cleanout, SKU gate) | no | partial | no | `markets-specialty.ts:302-305` stewardship audit; no frontend reference to "stewardship" |
| Relicense a saved seed lot | no | partial | no | `relicense_seed` `inputs.ts:516`; specialist action only in the tool index |
| Harvest comparison against last year | partial | partial | no | `FieldPerformanceCard` `crop-desk.tsx:569-733`; `history-desk.tsx`; no variety axis |
| Warnings and refusal reasons | partial | partial | partial | `OutcomeBanner` `outcome-banner.tsx:196-260` shows code and enabling tool only |
| Journal and inbox result of an order | yes | yes | partial | `journal-panel.tsx:33-133`; `TurnResultView` `protocol.ts:1231-1238` |

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

## Gaps

- Varieties are absent from the client contract. `observation.ts:1150-1167` projects only crop-level catalog fields (`cropId`, `name`, `category`, `seedRateQuantity`, `daysToMaturity`, `standLifeYears`); `TurnContext` (`protocol.ts:1191-1219`) has no variety slot and `CropDeskView` carries only `fieldHistory` (`protocol.ts:964-966`).
- The Crop desk offers one Plant button per crop with no variety choice (`crop-desk.tsx:186-251`), and the crop guide repeats the same catalog traits (`crop-desk.tsx:864-913`).
- `get_variety_ranking` returns yield and cold-risk factors with reasons (`observe.ts:1582-1680`), but it is a specialist read tool: it appears only in More tools and desk quick actions, never as a chore.
- The plant form exposes only required args plus `machine_id`/`operator` (`action-catalog.ts:1157-1186`); depth, downforce, seed SKU and variety stay hidden unless typed into the raw JSON editor (`action-dialog.tsx:200-210`).
- There is no field-fit card: `fieldStress` (`crop-plan.ts:71-174`) never reads `soilClass`, `stoneLoad`, lime age or past crops, and `phStatus` (`input-plan.ts:262-345`) shows one farm-wide pH gauge, not per-field values.
- Seed lots are aggregated product rows (`input-plan.ts:454-549`) with no variety SKU, trait licence or premium; `CropInputsCard` renders them as plain lines (`crop-desk.tsx:441-505`).
- There is no order drawer, no pending-order ETA, no cancel-with-refund preview, and no refuge planner; the refuge fields are bare numbers in a generic schema form.
- There is no stewardship panel and no route for it: the office tabs (`office-dialog.tsx:53-189`) have no stewardship section, and the Crops tab only filters records and actions (`office-dialog.tsx:61-66`); the glossary lacks "refuge", "cleanout" and "seed SKU" (`glossary.ts:18-431`).
- The stand card (`field-stand-card.tsx:161-266`) shows emerged plants, crust loss and a replant button, but not the variety, the seed actually consumed, establishment factors or the expected-yield note.
- `suggestions.ts:97-341` has no variety, refuge or seed-stock nudge, and `tutorial.ts:70-107` teaches only five generic objectives; `hints.ts:3-32` has no seed-order hint.

## Proposed UX

- **Seed board (Crop desk, top card):** a compact board with three tabs - Compare, Order, Stewardship - and a field selector that drives the whole board. Header chips: seed on hand, varieties available, refuge status, next delivery.
- **Field-fit card (Compare tab, left):** chips for soil class with its ceiling multiplier, compaction band, stone load against the crop ceiling, lime age in seasons, water status and the last three crops; each chip carries a word, a value and an icon, and a "what this changes" line on focus.
- **Variety comparison table (Compare tab, right):** one row per variety with relative maturity, cold-risk word, yield index, seed cost per acre and a "why this ranks" sentence; the header states "General ranking - not adjusted for this field" and a separate "Field fit" column shows only what the field card knows. Rows are keyboard-selectable; a compact toggle and a text export sit in the table toolbar.
- **Market offers strip (Order tab):** destination prices as a horizontal strip with buyer, price and age; a divider and the copy "Prices do not change the ranking" keep the two reads separate.
- **Order drawer:** product and variety pickers, quantity in bags with implied acres, deposit, delivery date, refuge acres with a required-versus-planned line, total cost and cost per acre; a pending-order list below with ETA and a Cancel that previews the refund.
- **Stewardship panel:** refuge required versus planted from real acres, cleanout hours, SKU gate state, documents filed and the next required evidence; a Relicense action for a saved lot with the engine quote.
- **Primary flow:** pick a field -> read the fit chips -> compare varieties -> open the order drawer -> confirm quantity, deposit and refuge -> see the order in the pending list -> plant the matched variety -> read the stand card -> return at harvest for the comparison.
- **Empty state:** "No seed ordered. Compare varieties, then order seed before the planting window." with a Compare button.
- **Stand card extension:** the variety badge, seed units consumed, establishment factors and an expected-yield note labelled estimate.
- **Harvest comparison:** a two-row card in FieldPerformance for this variety versus the field's previous season, with yield, grade and settlement, and the note "different season - compare with care".

## Data and server needs

- Add crop varieties to `TurnContext.crops` or a typed `CropDeskView.varieties` (relative maturity, yield index, cold tolerance, disease resistance, seed-cost premium, order availability) from `catalog/varieties.ts`; do not leak the run seed.
- Add per-field fit fields already in the observation but unprojected: `soilClass`, `soilClassMultiplier`, `stoneLoad`, `stoneCeiling`, `limeStatus` and the lime applied year/day from `LimeIncorporationState` (`foundation-seams.ts:213-218`), plus `ph` and `limeStale` from `fieldDecisionProjection` (`observe-alerts.ts:3222-3294`).
- Map `get_variety_ranking` and `get_seed_population_guide` into catalog verbs, and surface `recommend_lime` beside the pH card.
- Add pending input orders with product, variety, quantity, due day and refundable amount to the context (the engine already tracks `state.scheduled`).
- Project the refuge gate result (`refugeOrderGate`) and planted refuge acres; keep `refugeAcres` in the order preview as an estimate until the engine accepts it.
- Extend `PreviewResult.details` with variety, seed units, acres, deposit, delivery day and refuge shortfall, and render them in a dedicated order receipt rather than the generic settlement ticket.
- Keep `redactSeeds` (`observation.ts:64-91`): RNG seeds stay hidden while seed lots, seed units and variety SKUs remain visible.

## Accessibility

- Keyboard path: Crop desk -> Seed board -> tab -> comparison row -> order drawer -> confirm; focus is trapped in the drawer and restored to the row on close.
- The ranking never relies on colour: a rank number, a maturity word (early, mid, full) and a cold-risk word carry the same meaning as the bar.
- Units everywhere and tabular figures: seeds/ac, bags, $/ac, days, %.
- The comparison table has a compact mode and a copyable text export; the field-fit chips have text equivalents for each icon.
- Reduced motion stops row reordering and the order-row lock animation; the new order appears at once with a static highlight.
- Copy is 8th-grade and the first-use terms open the Handbook: maturity, refuge, cleanout, GDD, seed SKU.

## Player mental model and learnability

- **Prerequisites:** different seed varieties exist; fields differ; an order costs money and arrives later; some crops need refuge.
- **Likely misconception:** the highest-yielding variety is always best - the table must lead with cost, maturity risk and field fit, not yield.
- **First success:** ordering one variety and seeing it planted with its name on the stand card.
- **Teaching order:** field fit, then comparison, then order, then planting, then stewardship, then the harvest comparison.
- **Safe practice:** practice mode; an order can be cancelled before delivery with the refund preview, and a planting can be previewed before it binds.

## Usability risks

- **The general ranking is read as field-specific** - prevention: the table labels itself "not adjusted for this field" and the fit column is visually separate; recovery: the field-fit card shows the local modifiers.
- **A short fill or supplier strike is discovered at planting** - prevention: pending-order state and ETA on the board; recovery: alternate varieties or a new order from the same drawer.
- **Refuge is attested, not planted** - prevention: the panel counts real planted refuge acres and shows required versus planted; recovery: the contract gate names the shortfall and links the refuge planner.
- **A saved-seed fine is a surprise** - prevention: the plant preview names the trait restriction and the fine before confirm; recovery: relicense at the quote or buy certified seed.
- **Trust risk - the seed premium is shown as final** - prevention: cost per acre is labelled estimate until the order settles; recovery: the order receipt settles it.

## Emotional experience and pacing

- **Before:** curiosity and a little season anxiety while opening the Seed board.
- **During:** deliberate comparison - trade-offs, not guesswork - then the relief of a placed order.
- **After:** anticipation while the stand emerges; pride or a lesson at harvest.
- **Peak and ending:** the peak is a matched field that outyields its neighbour; the ending is the variety trial summary. Remove the feeling of gambling: every choice has visible reasons.

## Juice and feedback moments

- **Variety ordered** (level 2): the order row locks with a delivery chip and the pending list updates; reduced motion: static row; sound: one paper sound, opt-in.
- **Stand planted** (level 2): the field tile fills with the crop colour and a variety tag appears; reduced motion: colour and tag only; sound: none.
- **Refuge met** (level 2): the stewardship row turns to met with the acre numbers; reduced motion: static row; sound: none.
- **Harvest comparison** (level 3): the variety yield line settles against last year's; reduced motion: final lines; sound: none.

## Open questions

- Should the ranking ever read field data, or is a separate field-fit score the honest design?
- How many variety rows can a student compare before the table becomes noise?
- Is the harvest comparison the right reward, or does the stand card need a mid-season readout first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The ranking is clearly labelled as general and separate from market offers.
- [ ] The order shows cost per acre, deposit, delivery date and refuge requirement before confirm.
- [ ] Planting shows the variety and the seed actually consumed on the stand card.
- [ ] Refuge and cleanout are counted from real planted acres, not caller claims.
- [ ] A saved-seed or unlicensed lot is refused with the relicense or certified-seed path.
- [ ] The field-fit card names the soil-class ceiling separately from the current soil state.

## Core dependencies (out of scope)

- Variety traits, yield potential and maturity are catalog/engine truth.
- Soil-class yield multipliers, lime staleness, compaction and stone damage are engine models.
- Seed pricing, deposits, supplier fills and strikes are engine rules.
- Refuge and seed-SKU gates, stewardship fines and specialty settlement are engine authority.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; herd-work slice; field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - Varieties are absent from the client contract. `observation.ts:1150-1167` projects only crop-level catalog fields (`cropId`, `name`, `category`, `seedRateQuantity`, `daysToMaturity`, `standLifeYears`); `TurnContext` (`protocol.ts:1191-1219`) has no variety slot and `CropDeskView` carries only `fieldHistory` (`protocol.ts:964-966`).
  - The Crop desk offers one Plant button per crop with no variety choice (`crop-desk.tsx:186-251`), and the crop guide repeats the same catalog traits (`crop-desk.tsx:864-913`).
  - `get_variety_ranking` returns yield and cold-risk factors with reasons (`observe.ts:1582-1680`), but it is a specialist read tool: it appears only in More tools and desk quick actions, never as a chore. - likely addressed - verify
  - The plant form exposes only required args plus `machine_id`/`operator` (`action-catalog.ts:1157-1186`); depth, downforce, seed SKU and variety stay hidden unless typed into the raw JSON editor (`action-dialog.tsx:200-210`).
  - There is no field-fit card: `fieldStress` (`crop-plan.ts:71-174`) never reads `soilClass`, `stoneLoad`, lime age or past crops, and `phStatus` (`input-plan.ts:262-345`) shows one farm-wide pH gauge, not per-field values.
  - Seed lots are aggregated product rows (`input-plan.ts:454-549`) with no variety SKU, trait licence or premium; `CropInputsCard` renders them as plain lines (`crop-desk.tsx:441-505`).
  - There is no order drawer, no pending-order ETA, no cancel-with-refund preview, and no refuge planner; the refuge fields are bare numbers in a generic schema form.
  - There is no stewardship panel and no route for it: the office tabs (`office-dialog.tsx:53-189`) have no stewardship section, and the Crops tab only filters records and actions (`office-dialog.tsx:61-66`); the glossary lacks "refuge", "cleanout" and "seed SKU" (`glossary.ts:18-431`).
  - The stand card (`field-stand-card.tsx:161-266`) shows emerged plants, crust loss and a replant button, but not the variety, the seed actually consumed, establishment factors or the expected-yield note.
  - `suggestions.ts:97-341` has no variety, refuge or seed-stock nudge, and `tutorial.ts:70-107` teaches only five generic objectives; `hints.ts:3-32` has no seed-order hint.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
