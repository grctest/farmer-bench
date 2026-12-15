# Dry beans - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-10-dry-bean.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine models the 35 °C bean drying ceiling, the shared Sclerotinia pressure with sunflower, a food-grade contract and split/foreign-matter docks, and the harvest card shows the moisture band, but dry-bean lots settle in pounds and the dryer tool refuses any non-bushel lot, the air temperature is engine-owned rather than a player dial, and Sclerotinia pressure, splits and the 40 lb/ac N story never reach a player surface.

## What the prompt asks for

- Teach that dry beans are storage-sensitive: harvest in the 16-22% band, dry to 15% with air **below 35 °C**, and keep the bin cool.
- Make the three-year rotation and the shared Sclerotinia risk with sunflower visible before planting.
- Show the low 40 lb/ac nitrogen target as intentional, not as a missing input.
- Make split beans and foreign matter part of the grade story with dollars.
- Cover the contract fallback and the feed-diversion path.
- Guided Farm: a late-spring plan entry with a rotation warning, a dryer control card, a Harvest banner and the Market desk.
- Manual: the guide, rotation-history panel, dryer settings form, Field drawer and plant/scout/spray/harvest/dry/store/sell actions.
- AI cockpit: a Dry Bean job card with stand, Sclerotinia pressure, moisture and the model's drying decisions.
- A dryer air dial bounded to a safe band with a hard 35 °C line, defaulted below it, updating time, fuel cost and heat-damage risk before the batch starts.
- A bin and airflow picker by name with a spoilage clock and aeration advice.
- Accessibility: a numeric input beside the dial, the 35 °C threshold announced, units on every table, and 360 px stacking with 44 px handles.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dry-bean guide with storage-sensitive badge, 35 °C ceiling and rotation note | partial | partial | no | The guide card shows only name, category, maturity, seed rate and stand life (`crop-desk.tsx:1686-1740`); `sharedPathogenNote` exists for dry bean (`observability.ts:1860-1864`) but is never rendered; no varieties exist for dry bean (`varieties.json`) |
| Planting window and rotation verdict | partial | partial | no | The Guided season wizard shows the window, optimum, rotation effect and plant-back (`season-plan.ts:106-192`); the Crop desk shows a generic rotation hint and verdict (`crop-desk.tsx:1873-1909`, `:1982-2028`) |
| Shared Sclerotinia pressure with sunflower before planting | partial | partial | no | Sclerotinia settles for dry bean and sunflower at harvest (`crop-completion-harvest.ts:285-350`); field status publishes `sclerotiniaPressure` for dry bean (`observability.ts:699-708`); no frontend reads it |
| 40 lb/ac N target explained as intentional | partial | partial | no | The nitrogen planner shows MRTN, credits and uptake (`crop-desk.tsx:1246-1375`); no crop-specific note says dry beans fix their own N; N reference is 40 (`catalog/data/crops/dry_bean.json:103`) |
| Harvest moisture band and severe gate | partial | partial | no | The readiness card shows the 15-16% ideal, 15% safe and 22% severe bands from the handling profile (`crop-plan.ts:758-914`, `crop-desk.tsx:2057-2149`); TW 60 lb/bu and the 18% drying gate are published (`grain-handling.json`) |
| Dryer card with a hard 35 °C line and live cost/heat preview | partial | partial | no | `dry_batch` exists (`action-catalog.ts:830-841`) and the form exposes target moisture 8-25 default 15 with no air field (`action-fields.ts:724-737`); the engine ignores a caller `dryingTempC` and uses persisted dryer state (`tools/registry/storage.ts:1217-1226`, `:1248`); the 35 °C bean ceiling is `drying.ts:1904`, `:1910-1914` |
| Drying actually possible on a dry-bean lot | no | no | no | `dryBatch` refuses every lot whose unit is not `bu` with `NON_GRAIN_LOT` (`tools/registry/storage.ts:1158-1166`); dry beans harvest in pounds (`catalog/data/crops/dry_bean.json:59-66`) |
| Heat damage shown before and after | partial | partial | no | Overheat stamps `heat_damaged` grade and a bounded value loss (`drying.ts:866-951`); the result exposes `maxDryingAirTempC` and `heatDamageShare` (`tools/registry/storage.ts:1459-1461`); the form shows neither before commitment |
| Bin card with spoilage clock and aeration advice | partial | partial | no | Storage hints show moisture, temperature, wet holding and the heating gate (`storage-desk.tsx:241-366`); the bin strip shows a heating badge (`crop-desk.tsx:2187-2229`); aeration is a generic Manual tool |
| Splits and foreign matter in the grade ticket | partial | partial | no | Docks and refusal shares are modelled (`crop-quality.ts:2237-2270`, `:2297-2350`); the sale estimate shows grade discount and dockage (`sale-estimate.ts:44-104`); splits and FM are not on the lot card or published lot fields |
| Food-grade contract with gates and fallback | partial | partial | no | `food_grade_dry_bean` terms exist at 90 ¢/bu with a grade certificate (US No. 1) (`specialty-contracts.ts:793-889`); the Contract book shows signed contracts and max moisture only (`contract-book.tsx:113-251`); the 0.8x fallback is `timing-curves.ts:1111` |
| AI job card with stand, Sclerotinia, moisture and drying decisions | no | no | partial | The cockpit is a generic job launcher with a strategy brief and log/timeline (`AIScreen.tsx:455-500`, `:812-860`) |

Legend: yes = the surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists; every evidence cell names the component, module or tool.

## Gaps

- The dryer cannot run on a dry-bean lot at all: `dryBatch` rejects non-bushel units (`tools/registry/storage.ts:1158-1166`), and dry beans are a pound crop (`catalog/data/crops/dry_bean.json:59-66`). The 35 °C ceiling is modelled but unreachable from the dashboard.
- The air temperature is not a player control: the engine reads the persisted dryer state and echoes a caller `dryingTempC` as ignored (`tools/registry/storage.ts:1217-1226`, `:1248-1255`). A dial that writes it would be dishonest; the UI needs a readout plus the crop ceiling.
- Sclerotinia pressure is published (`observability.ts:699-708`) and the shared-host note exists (`:1877-1881`), but neither is rendered; the rotation timeline shows only a generic reason (`crop-desk.tsx:1982-2028`).
- The 40 lb/ac N target has no explanation; the planner's MRTN row reads as the recommended rate, not as a deliberate low-N crop (`crop-desk.tsx:1326-1331`).
- Splits and foreign matter never reach the player: they price the dock (`crop-quality.ts:2237-2270`) but are absent from `SaleableLotObservation` (`observe.ts:2211-2248`) and the lot card.
- The dryer result's `maxDryingAirTempC` and `heatDamageShare` are shown only after the fact in raw details (`tools/registry/storage.ts:1459-1461`), not as a before/after preview.
- The food-grade programme's grade-certificate gate is not visible beside the contract (`specialty-contracts.ts:793-889`).
- No dry-bean-specific empty state, lesson or glossary entry exists (`glossary.ts` has only generic protein, moisture and dockage).

## Proposed UX

- **Guide card.** Header "Storage-sensitive · shared Sclerotinia host", the May 15-Jun 20 window and the Sep 20-Oct 20 harvest window. Three short strips: "Harvest 15-16%, dry gently", "Air above 35 °C splits the seed coat", and "N target 40 lb/ac: beans fix much of their own N; this is a plan, not a gap".
- **Rotation card.** A three-year strip with sunflower named as the shared Sclerotinia host, a pressure meter, and a "why three years?" expander; if sunflower was the previous crop, the meter rises with the cause and a suggested break crop.
- **Planting dialog.** Population bounded around 105,000 seeds/ac, expected stand 87.5%, the low-N note beside the N field, seed cost and the harvest-window estimate; a receipt closes it.
- **Dryer card.** Read the persisted air temperature and the crop ceiling side by side: "Air 35 °C ceiling for beans · current 35 °C". If a lot is dryable, target moisture is bounded to 15% (the safe max) with a warning that 15 is not "drier is better". Show time, fuel cost and projected grade at the chosen target before the batch, then a receipt with moisture in/out, cost and any heat loss.
- **Honest unit handling.** If the lot is pound-denominated and the dryer is bushel-only, the card says so up front: "This dryer works in bushels; this lot is in pounds. Aeration is available, drying is not" and offers the aeration path.
- **Bin card.** Moisture, temperature, days held, airflow on/off, spoilage clock and a one-line recommendation; a missing moisture reading reads "not published" and blocks the batch.
- **Market desk.** The food-grade contract card with each gate (approved SKU, segregation, moisture record, grade certificate) marked pass, fail or not tested, the commodity channel and feed diversion beside it, and the net dollars for each.
- **Lot card.** Splits, foreign matter, moisture and grade with the dollar effect of each, so a sample-grade lot explains itself.

## Data and server needs

- Allow drying of non-bushel grain lots, or publish an aeration-only path for pound lots; today `dryBatch` hard-refuses them (`tools/registry/storage.ts:1158-1166`).
- Publish the persisted dryer air temperature and the crop ceiling as typed action-input metadata rather than result-only details (`tools/registry/storage.ts:1248`, `:2297-2300`).
- Add `splitsPct` and `foreignMaterialPct` to the saleable-lot observation and protocol (`observe.ts:2211-2248`, `protocol.ts` sale lot view).
- Project `sclerotiniaPressure` and the shared-host note to the field card, not only to the tool output (`observability.ts:699-708`, `:1877-1881`).
- Carry the N reference and a crop-N note into the crop projection; the catalog has `nitrogen_reference_lb_ac` (`catalog/data/crops/dry_bean.json:103`) but the frontend planner never sees it.
- Surface specialty programme terms and gate states (`specialty-contracts.ts:793-889`) on the market desk.
- The field array is `readonly unknown[]` (`protocol.ts:4214`), so a Sclerotinia or stand readout has no typed contract.

## Accessibility

- The air-temperature readout is text with its unit, and the 35 °C threshold is announced by name and number, not implied by a line colour.
- Every moisture and temperature value carries `%` or `°C`; tables announce units and sort by net price.
- Warnings pair text, icon and colour; the heat-damage warning is a live region.
- The dryer card stacks to one column at 360 px with no horizontal overflow, and any dial or stepper handle is 44 px.
- Reduced motion keeps the drying progress as a static bar with final values.

## Player mental model and learnability

- **Prerequisites:** the student has used a grain dryer and seen a rotation lesson, and can read a moisture band and a grade ticket.
- **Likely misconception:** dry beans can be dried like corn with hot air, and beans need a big N dose like corn. The dryer card pins 35 °C to visible heat damage, and the planting dialog explains the 40 lb/ac target.
- **First success:** harvest a lot inside the band, set a target at or below 15%, watch moisture fall without a quality loss, and see the grade hold.
- **Teaching order:** the gentle harvest band, the 35 °C drying ceiling, low N as intentional, the three-year rotation and shared Sclerotinia host, splits and foreign matter, contract fallback and feed diversion.
- **Safe practice:** the dryer preview shows time, cost and heat damage before the batch runs, and a rejected lot can be compared with feed diversion before choosing.

## Usability risks

- **Assuming the dryer will run on a bean lot** - prevention: the unit mismatch is stated before the form opens; recovery: the aeration path is offered with its own cost and benefit.
- **Cranking the dryer past 35 °C** - prevention: the ceiling and its reason are visible, with a projected quality loss; recovery: the receipt names the heat share and the grade effect.
- **Planting after sunflower without noticing** - prevention: the rotation meter names sunflower as the shared host before planting; recovery: an outbreak explains itself with the rotation lesson attached.
- **Treating 40 lb/ac N as a bug** - prevention: the planting dialog explains the crop's N behaviour; recovery: the guide's N note is one click away.
- **Assuming a rejected lot still pays** - prevention: the grade ticket shows splits and dockage in dollars; recovery: feed diversion and contract fallback are shown together.
- **A missing moisture reading treated as dry** - prevention: "not published" blocks the batch with an explanation; recovery: the bin card offers a manual sample entry or a check.

## Emotional experience and pacing

- **Before:** care and caution - a crop that asks for gentleness.
- **During:** attentive drying, with the 35 °C ceiling as a steady hand rather than a hidden cap.
- **After:** relief when a fragile lot grades well, or an honest lesson when it does not.
- **Peak and ending:** the dryer holding below the line is the peak; the graded lot ticket is the ending. Remove the feeling that drying is a set-and-forget chore.

## Juice and feedback moments

- **Dryer set at or below the ceiling** (level 1): the readout settles under the 35 °C line and the moisture estimate updates; reduced motion: the same values; sound: none.
- **Drying batch completes** (level 2): the moisture bar reaches the target and the quality meter holds; reduced motion: final values highlighted; sound: opt-in fan wind-down.
- **Sunflower-history warning** (level 1): the Sclerotinia meter rises with a named cause; reduced motion: same; sound: none.

## Open questions

- Is a hard ceiling clearer than a free dial with damage feedback, given that the air temperature is engine-owned today?
- How much split-bean detail does a student need before the grade ticket makes sense?
- Does the shared sunflower host actually change a rotation plan, or is it a footnote?
- The prompt teaches a 16-22% harvest band while the catalog ideal is 15-16%; which band should the harvest card teach without confusing the two?

## Acceptance criteria

- [ ] A student understands the 35 °C drying ceiling and why it matters.
- [ ] Sunflower history visibly raises Sclerotinia pressure before planting.
- [ ] The low 40 lb/ac N target is explained rather than looking like a bug.
- [ ] Splits and foreign matter affect the grade ticket with dollars shown.
- [ ] A rejected lot offers feed diversion or contract fallback without minting money.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or bin id appears on a player surface; bins are chosen by name.
- [ ] The air temperature is unit-labelled and bounded by the crop ceiling, and the ceiling is explained rather than silently enforced.
- [ ] The dryer card shows moisture, temperature and days held beside the setting, with projected grade and cost before the batch; the batch ends in a receipt.
- [ ] A pound-denominated lot either dries safely or is told plainly why it cannot, and a missing moisture value reads "not published", never zero.
- [ ] The dryer card is axe-clean, keyboard complete, and fits 360 px with 44 px targets.
- [ ] A test names the behaviour: an over-ceiling air setting surfaces a heat-damage warning and a projected quality loss before confirmation.

## Core dependencies (out of scope)

- The drying, heat-damage and storage-rot models.
- The shared Sclerotinia pathogen model across sunflower and dry bean.
- The 60 lb/bu grain profile and grade rules.
- Dry-bean market pricing and the food-grade contract settlement.
