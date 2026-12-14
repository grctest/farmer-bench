# Corn (field) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-01-corn.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - corn is a real catalog crop and the Crop desk now carries a guide, stress chips, rotation hints, stand/replant, harvest readiness, loss explanations, bins and a sale estimate, but the planting preview, nitrogen planner, moisture-band harvest panel, dryer workspace, channel comparison and insurance deadline are still missing.

## What the prompt asks for

- Corn as the approachable "learn the season" crop: a full plant, tend, harvest, store and sell loop with no hidden steps.
- Teaching the four levers: planting timing, nitrogen, water at flowering and harvest moisture.
- Continuous-corn penalty and rotation credit visible before a field is committed.
- Every yield loss turned into a named, explainable cause.
- Storage as a decision: dry, aerate, sell now, or gamble on price and risk spoilage.
- Stewardship: no sprays beside foraging hives, safe bin entry, no over-application on wet ground.
- A corn guide with a season ribbon, "likes/struggles" chips, rotation memory and a "what can go wrong" checklist.
- A field card with a stage timeline, stand count, stress chips, a pollination note and the next best action.
- A planting dialog with a soil-temperature gauge against the 10 °C gate, trafficability, variety comparison, population, cost breakdown and the insurance final-planting marker.
- A nitrogen planner with a split timeline, soil-supply bar, leaching warning and cost per pound.
- A harvest readiness panel with the market band, safe-storage band, severe-moisture warning, drydown forecast, header match, shrink and drying cost.
- A graded grain ticket, a bin/dryer workspace and a market desk that compares channels and always matches the settlement.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Corn guide with season ribbon and rotation memory | partial | partial | no | Crop guide lists name, category, maturity, seed rate, stand life (`crop-desk.tsx:867-906`; `crop-plan.ts:257-285`); no ribbon, likes/struggles or "what can go wrong" |
| Field card with stage, stand, stress chips | partial | partial | no | Field tiles show crop and stage (`view-model.ts:130-146`); stress chips and rotation hint in Crop desk (`crop-desk.tsx:973-1075`; `crop-plan.ts:71-176`, `216-247`); stand & replant card (`field-stand-card.tsx:161-260`); no pollination note or next best action |
| Planting dialog with soil-temp gate and trafficability | partial | partial | no | Crop season wizard previews soil temp and trafficability (`crop-season-wizard.tsx:10-152`; `season-plan.ts:35-121`); engine returns planting window, ranked varieties, settlement risk and rotation interval (`registry-work-order-planting.ts:1697-1720`) but the dialog shows a generic preview |
| Variety comparison, population, cost breakdown | no | partial | no | `plant_field` schema plus `suggestedInputValue` for seed units (`action-catalog.ts:1317-1365`); no comparison table |
| Insurance final-planting marker | no | no | no | Insurance claim wizard exists (`insurance-claim-wizard.tsx`) but no planting-deadline marker anywhere |
| Nitrogen planner | no | partial | no | `fertilise_field` is a labeled action (`action-catalog.ts:96-104`); no uptake curve, soil-supply bar or leaching warning |
| Water at flowering | partial | partial | no | Irrigation action (`action-catalog.ts:124-133`); field desk shows soil moisture hints (`field-desk.tsx:84-96`, `160-230`); no flowering-specific warning |
| Harvest readiness with moisture bands | partial | partial | no | Readiness reasons use only a 15% threshold (`crop-plan.ts:292-351`; `crop-desk.tsx:1098-1145`); the engine estimates moisture and losses (`harvest-moisture.ts:30`, `270`, `373`) but they are not projected |
| Named loss explanations | partial | partial | no | Alerts matching a field plus attributed harvest factors (`crop-desk.tsx:1148-1180`, `569-730`; `crop-plan.ts:365-389`; `harvest-attribution.ts`) |
| Storage decision and bin risk | partial | partial | no | Bin strip (`crop-plan.ts:400-425`; `crop-desk.tsx:1183-1228`); Storage desk lot passport, moisture/held/wet/heating table (`storage-desk.tsx:82-150`, `315-450`); safe-moisture hint at 15.5% (`storage-desk.tsx:23`, `152-204`) |
| Dryer workspace | no | partial | no | Dryer asset view (`protocol.ts` `DryerAssetView`) rendered in Equipment desk (`equipment-desk.tsx:1441-1486`); no batch queue, fuel or cost preview in the crop flow |
| Market channel comparison and matched ticket | no | partial | partial | Saleable lots and buyer board (`market-depth.tsx:52-120`, `252-330`); grain sale wizard with estimate (`grain-sale-wizard.tsx:57-135`; `sale-estimate.ts:8-47`); settlement ticket (`market-depth.tsx:397`) |
| Flowering spray hazard before confirm | no | partial | no | Spray description carries pollinator/label gates (`field-work.ts:405-417`); no adjacency warning in the client |
| Continuous-corn penalty in bushels and dollars | no | partial | no | Rotation hint says "continuous-crop penalty risk" (`crop-plan.ts:240-246`); history shows a penalty factor (`crop-desk.tsx:1060-1075`) but no cost comparison |
| Empty states | no | partial | no | "No corn on the farm yet" walkthrough absent; "No storage lots reported" exists (`crop-desk.tsx:1189-1193`) |

Legend: `yes` = the surface exists and is usable; `partial` = some evidence or only a generic form; `no` = not represented in that surface.

## Gaps

- The crop guide is five scalar facts; it does not teach corn's window, rotation memory or failure modes (`crop-desk.tsx:867-906`).
- The planting dialog's most valuable engine output - `plantingWindow`, `rankedVarieties`, `settlementRisk`, `rotationInterval` (`registry-work-order-planting.ts:1697-1720`) - is buried in a generic preview ticket (`action-dialog.tsx:249-336`).
- The soil-temperature gate is a prose warning in `season-plan.ts:73-110`, not a gauge against the catalog's 10 °C gate (`provisional.ts:289`).
- Harvest readiness hard-codes 15% (`crop-plan.ts:338-344`); the 15-20% market band, 13-15% storage band and 22% severe warning do not exist in the UI.
- No drydown forecast, header match, shrink or drying cost before the combine is booked, though the engine has moisture and loss estimates (`harvest-moisture.ts:30`, `270`, `373`).
- The bin strip shows moisture and risk but no spoilage clock or aeration action (`crop-plan.ts:400-425`).
- No channel comparison (spot, co-op, CSA, food hub, identity-preserved) and no explanation of how a price was built (`market-depth.tsx:252-330`).
- The continuous-corn penalty is a phrase and a factor, never bushels and dollars (`crop-plan.ts:240-246`).
- No nitrogen plan view: product, rate, timing, soil supply and leaching risk are form fields only.
- Bee-hazard adjacency is enforced server-side but not shown before the spray confirm (`field-work.ts:405-417`).
- No insurance final-planting marker even though insurance surfaces exist (`insurance-claim-wizard.tsx`).
- No empty state teaches the first corn field; the catalog card is the only entry point (`crop-desk.tsx:844-865`).

## Proposed UX

- Crop desk "Corn" hero card: a season ribbon (planting window, optimum band, final planting day, harvest window), soil/weather chips, a rotation memory line ("last year: soybean - legume N credit possible"), and a "What can go wrong" checklist that links each cause to the scout action. Everything else stays collapsed below it.
- Field card: stage timeline (planted, emergence, vegetative, flowering, fill, mature) with the current stage lit, stand count, a chip row (water, nitrogen, heat, disease), a pollination note at flowering, and one "Next best action" button.
- Planting dialog: soil-temperature gauge against 10 °C, trafficability badge, a three-row variety table (maturity, trait, expected band), population estimate, a cost breakdown (seed, fertilizer, lime, machine, crew), and the insurance marker on the window ribbon. All projection rows carry an `estimate` tag; the engine's seed cost stays settled.
- Nitrogen planner drawer: split timeline (pre-plant, sidedress), a soil-supply bar, a leaching warning on wet ground, and cost per pound, with a preview before applying.
- Harvest panel: moisture gauge with the market band, storage band and a severe warning near 22%, drydown forecast, matched-header check, shrink and drying cost, then "Book the combine" with a confirm.
- Bin/dryer workspace: one card per bin with moisture, temperature, days held, wet-hours, spoilage risk and aeration; the dryer as a batch queue with fuel and cost. Actions are explicitly labeled and confirmed.
- Market desk: channel comparison table with net per unit per channel, buyer standing notes, and a settlement preview that matches the ticket.
- Empty states: "No corn on the farm yet" opens a short guided plant-a-field walkthrough; "No lots in storage" explains that harvest fills a bin or the grain goes to a buyer.

## Data and server needs

- `TurnContext.crops`, `fields`, `machines`, `workOrders`, `records` and `desks.crop/market/storage/equipment` already exist (`protocol.ts:1191-1219`); the UI needs structured projections, not new simulation.
- `plant_field` already returns `plantingWindow`, `rankedVarieties`, `settlementRisk` and `rotationInterval` (`registry-work-order-planting.ts:1697-1720`); add them to the preview/details contract instead of a free-form details bag.
- `FieldHistoryView` already carries rotation acceptance and penalty factor (`protocol.ts:1075-1100`); add the penalty in bushels and dollars, computed server-side from the stand estimate.
- Harvest moisture and loss functions exist (`harvest-moisture.ts:30`, `270`, `373`) and drying helpers exist (`drying.ts:404`, `455`); project an estimate with an explicit `estimate` flag.
- `DryerAssetView` and `StorageDeskView` already describe bins and the dryer (`protocol.ts:1023-1035`, `StorageDeskView`); add wet-holding hours and a spoilage clock if the engine has them.
- Insurance final-planting day needs a catalog/session projection (`insurance-engine.ts`); do not invent it in the client.
- Bee-hazard adjacency is already computed for spray (`application-constraints.ts`); publish it to the client before confirm.

## Accessibility

- Full keyboard path for plant, tend, harvest, store and sell, with a visible focus ring on every card and dialog.
- Units always labeled (bu/ac, lb/ac, °C, mm, $/bu); no unlabeled percentages.
- Stress chips pair color with an icon and text; grade and moisture never rely on color.
- The stage timeline and season ribbon honor reduced motion; no essential information lives only in an animation.
- Numbers use grouped thousands and a consistent cents format; every price shows its unit.
- Long tables (variety, channel, bin) have captions and right-aligned tabular figures.

## Player mental model and learnability

- **Prerequisites:** the student can read a field tile (crop, stage, acres) and knows a season has planting, growing and harvest windows.
- **Likely misconception:** rain equals enough water. The field card must show rainfall and soil-moisture separately (`field-desk.tsx:84-96`, `160-230`).
- **First success:** plant one field with the window ribbon and the 10 °C gauge visible, then watch the stage advance.
- **Teaching order:** field selection, planting window and soil temperature, nitrogen basics, harvest moisture, storage and sale.
- **Safe practice:** the first field is low-stakes and the corn guide stays one click from the field card; the planting form keeps every value after a rejection.

## Usability risks

- **Reading the moisture band as a target** - prevention: label it as a range in text ("13-15% safe storage, 15-20% market"); recovery: the harvest panel explains the trade-off before the combine is booked.
- **Committing a field without seeing the rotation penalty** - prevention: the rotation-fit hint sits beside the picker; recovery: the preview shows the penalty in bushels and dollars and can be cancelled.
- **Losing the planting form after a rejection** - prevention: inline validation; recovery: keep every value and link the error to the field.
- **Trusting a yield band as settled** - prevention: every projection is marked `estimate` and the graded ticket is visually separate; recovery: the journal places estimate beside actual.

## Emotional experience and pacing

- **Before:** curiosity and ownership - "which field fits corn?".
- **During:** focus, with a little tension at the planting window and at tassel weather.
- **After:** relief and pride at harvest; honesty, not shame, when the yield falls short.
- **Peak and ending:** the combine bringing in a graded lot is the peak; the market ticket is the ending. Both should feel earned and legible.

## Juice and feedback moments

- **Planting confirm** (level 2): the seed glyph travels to the field, the stage chip crossfades and cash settles; reduced motion: instant tile flash with the result strip; sound: opt-in dry papery click.
- **Stress chip expands** (level 1): a short "why" card with stage, cause and mitigation; reduced motion: same; sound: none.
- **Harvest** (level 3, Guided milestone): the yield counts to the exact value, the bin fills and the moisture gauge settles; reduced motion: final values with a highlight; sound: opt-in rustle.
- **Badly stored lot** (level 2): the spoilage clock advances in warm amber, not alarm red; reduced motion: static clock; sound: none.

## Open questions

- What is the smallest starter field that makes the first planting meaningful without overwhelming a new student?
- Should the corn guide open automatically on first visit, or wait until the player asks?
- Which yield-loss cause is most common in a student's first season, and is it the one the UI explains best?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] A student can go from an empty field to sold corn without reading JSON or a tool name.
- [ ] The planting dialog shows window position, soil-temperature gate and insurance deadline before commit.
- [ ] Every yield-loss event has a named cause, a magnitude and a suggested response in the journal.
- [ ] The harvest panel previews moisture, shrink, drying cost and storage risk before the combine is booked.
- [ ] A badly stored lot visibly loses value, and the bin card explains why.
- [ ] Every sale channel shows the same graded settlement the student receives.
- [ ] A rejected or unsellable lot has a defined next action and never becomes unexplained cash.
- [ ] A flowering spray beside hives shows the hazard before the student confirms.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or inbox and inspectable.

## Core dependencies (out of scope)

- The physiological yield model, weather generation, disease pressure and nutrient uptake curves that decide the bushels.
- The market price simulation and the scoring formula.
- Catalog data for varieties, machine capacities and grain-handling profiles.
- Cross-year save semantics for a crop whose harvest crosses the season boundary.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - handling profile
  - planting preview
- **Still open** (this report's own Gaps):
  - The crop guide is five scalar facts; it does not teach corn's window, rotation memory or failure modes (`crop-desk.tsx:867-906`). - still open
  - The planting dialog's most valuable engine output - `plantingWindow`, `rankedVarieties`, `settlementRisk`, `rotationInterval` (`registry-work-order-planting.ts:1697-1720`) - is buried in a generic preview ticket (`action-dialog.tsx:249-336`). - still open
  - The soil-temperature gate is a prose warning in `season-plan.ts:73-110`, not a gauge against the catalog's 10 °C gate (`provisional.ts:289`). - still open
  - Harvest readiness hard-codes 15% (`crop-plan.ts:338-344`); the 15-20% market band, 13-15% storage band and 22% severe warning do not exist in the UI. - still open
  - No drydown forecast, header match, shrink or drying cost before the combine is booked, though the engine has moisture and loss estimates (`harvest-moisture.ts:30`, `270`, `373`). - still open
  - The bin strip shows moisture and risk but no spoilage clock or aeration action (`crop-plan.ts:400-425`). - still open
  - No channel comparison (spot, co-op, CSA, food hub, identity-preserved) and no explanation of how a price was built (`market-depth.tsx:252-330`). - still open
  - The continuous-corn penalty is a phrase and a factor, never bushels and dollars (`crop-plan.ts:240-246`). - still open
  - No nitrogen plan view: product, rate, timing, soil supply and leaching risk are form fields only. - still open
  - Bee-hazard adjacency is enforced server-side but not shown before the spray confirm (`field-work.ts:405-417`). - still open
  - No insurance final-planting marker even though insurance surfaces exist (`insurance-claim-wizard.tsx`). - still open
  - No empty state teaches the first corn field; the catalog card is the only entry point (`crop-desk.tsx:844-865`). - still open
- **Verification:** 2026-12-13 wave audit; sampled: `fieldRisk` chips render per field row (`crop-desk.tsx:1812-1868`), `cropHandlingProfile` backs the handling profile (`crop-desk.tsx:295`; `crop-plan.ts:639`), `plantingWindows` feeds the season/planting options (`season-plan.ts:107`), `rotationHint` is used beside the crop rows (`crop-desk.tsx:1813`) and the weed screen is a real Pest-desk section (`pest-desk.tsx:342,1165`). The crop-protection drawer also exists (`pest-desk.tsx:333,1380`). Not verified addressed: moisture bands, drydown forecast, spoilage clock.
