# Corn (field) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-01-corn.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the plant, tend, harvest and sell verbs exist as labeled chores and the field tiles show crop and stage, but the corn guide, stress chips, nitrogen planner, harvest readiness panel, bin/dryer workspace and market desk are all missing.

## What the prompt asks for

- Make corn the approachable full-season loop: plant → tend → harvest → store → sell with no hidden steps.
- Teach four levers in plain language: planting timing, nitrogen, water at flowering, harvest moisture.
- Show the continuous-corn penalty and the soybean/alfalfa rotation credit before committing a field.
- Turn every yield loss into a named, explainable cause (crusting, heat at tassel, frost, disease, header mismatch, wet grain).
- Treat storage as a decision: dry, aerate, sell now or gamble on price with spoilage risk.
- Reward stewardship: no sprays beside foraging hives, safe bin entry, no over-application of nitrogen on wet ground.
- Provide a corn guide, Field card with a stage timeline and chips, planting dialog with soil-temperature and insurance markers, nitrogen planner, harvest readiness panel, grain ticket, bin/dryer workspace, market desk and empty states.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the corn guide | no | partial | no | `RecordsDialog` is a flat id list (`records-dialog.tsx`); `get_crop_guide` exists in the tool browser and its text lands in the inbox (`inbox-card.tsx`) |
| Choose a field with a rotation-fit hint | partial | partial | no | Field selection on the map then the Plant action targets it (`farm-board.tsx`, `selected-entity.tsx`); no rotation hint |
| Plant with window, soil temperature and insurance gates | partial | partial | no | Generic `plant` action (`action-catalog.ts:44-52`); schema form and dry-run preview (`action-dialog.tsx`, `schema-form.tsx`); field work is dry-runnable (`registry.ts:218-230`) |
| Field stage timeline and stress chips | partial | partial | no | Tiles show crop/stage/acres only (`view-model.ts:72-88`, `farm-board.tsx:93-159`); Manual shows alerts and deadlines (`evidence-lists.tsx`) |
| Nitrogen planning with uptake curve and cost | partial | partial | no | `Fertilize a field` is a generic form (`action-catalog.ts:63-71`); `get_corn_mrtn_n_rate_band` is a tool-browser entry |
| Harvest readiness: moisture, shrink, drying, header | no | partial | no | `harvest_field` form only (`action-catalog.ts:101-110`); `get_field_harvest_outlook` is a tool-browser entry |
| Bin and dryer workspace | no | partial | no | Storage tools (`store_grain`, `manage_storage`, `get_storage_status`) are in the Manual tool browser; Guided Farm has no storage surface |
| Market desk with channel comparison | partial | partial | no | `Sell product` is one generic action (`action-catalog.ts:311-316`); `manage_markets`/`get_market_channels` are tool-browser entries |
| Journal with cause, magnitude and next step | partial | partial | no | `explainCode` plus message (`language.ts:32-38`); `TurnResultView` has no per-call data (`protocol.ts:681-688`) |

## Gaps

- No corn guide screen: windows, stage list, rotation memory and "what can go wrong" are not rendered anywhere; Records only lists entity ids.
- The Field card is a single summary line (`selected-entity.tsx:13-42`): no stage timeline, stand count, water/N/heat/disease chips, pollination note or next-best-action button.
- The planting dialog shows schema fields only: no window ribbon, soil-temperature gauge against the 10 °C gate, trafficability badge, variety comparison, cost breakdown or insurance final-planting marker.
- No nitrogen planner, harvest readiness panel, grain ticket, bin/dryer workspace, market desk or season review.
- Losses arrive as codes and messages, not bushels and dollars; there is no "why" card behind a stress chip.
- No pollinator-adjacency warning before a flowering spray; hive context is not in `TurnContext`.
- No empty states tailored to corn ("No corn on the farm yet", "No lots in storage").

## Proposed UX

- **Corn guide** dialog at Records → Crops → Corn: season ribbon (planting window, optimum band, final day, harvest window), "likes/struggles" soil and weather chips, rotation-memory explainer and a "what can go wrong" checklist linking to scouting.
- **Field card** drawer (opened from the map tile): stage timeline, stand count, water/nitrogen/heat/disease chip row, pollination note at flowering and a **Next best action** button.
- **Planting dialog**: soil-temperature gauge against the 10 °C gate, trafficability badge, variety table with maturity/trait trade-offs, population estimate, cost breakdown and the insurance marker on the window ribbon.
- **Nitrogen planner**: split-application timeline, "how much is left in the soil" bar, leaching warning on wet ground and cost per pound.
- **Harvest readiness panel**: moisture against the 15-20% market band and 13-15% safe-storage band, severe warning near 22%, drydown forecast, matched-header check and expected shrink/drying cost before booking the combine.
- **Bin/dryer workspace**: one card per bin (moisture, temperature, days held, spoilage risk, aeration) and dryer batches with fuel and cost.
- **Market desk**: channel comparison (spot elevator, co-op, CSA, food hub, identity-preserved), standing notes and a settlement preview that matches the actual payout.
- Primary flow: empty field → select on map → Corn guide → Plant with window/soil-temp/cost preview → Field card chips and journal causes → harvest panel → bin or dryer → market desk → graded sale ticket.

## Data and server needs

- `TurnContext.fields` already carries raw field records; add a typed projection: cropId, variety, stage, GDD, stand, soil temperature/moisture, N status, stress flags, disease pressure, grain moisture, harvest outlook, insurance window and rotation history.
- Add crop-guide content (from the catalog), storage bins/dryer state, market quotes/channels/contracts and pollinator-hive locations.
- Protocol: `CropGuideView`, `FieldDetailView`, `PlantingPreviewView`, `HarvestReadinessView`, `BinView`, `GrainTicketView`, `MarketQuoteView`.
- Routes: `GET /api/sessions/:id/crops/:cropId/guide`, `GET /api/sessions/:id/fields/:fieldId`, `GET /api/sessions/:id/storage`, `GET /api/sessions/:id/market`; previews continue through `POST /api/sessions/:id/preview`.
- Redactions: `redactSeeds` strips any key containing "seed" from the observation (`observation.ts:22-36`), so seed lots and seeding state need a deliberate safe projection; `records.ts` skips market, climate and evidence (`records.ts:15-29`), so the guide cannot be rebuilt from Records.

## Accessibility

- Keyboard path for plant → tend → harvest → store → sell with visible focus on every card and dialog.
- Units always labeled (bu/ac, lb/ac, °C, mm, $/bu); a setting toggles bushels/hectares without changing underlying numbers.
- Stress chips pair color with icon and text; grade and moisture never rely on color.
- Timeline and weather ribbon honor reduced motion; numbers use grouped thousands and a consistent cents format.
- Plain-language mode defines agronomic jargon on first use.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can go from empty field to sold corn, and the planting dialog shows window position, soil-temperature gate and insurance deadline before committing.
- [ ] Every yield-loss event has a named cause, a magnitude and a suggested response.
- [ ] The harvest panel previews moisture, shrink, drying cost and storage risk before the combine is booked.
- [ ] A badly stored lot visibly loses value, and the bin card explains why.
- [ ] A flowering spray beside hives shows the hazard before confirmation.

## Core dependencies (out of scope)

- The physiological yield model, weather generation, disease pressure and nutrient uptake curves that decide bushels.
- The market price simulation and the scoring formula that converts a season into a FarmBench score.
- Catalog data for varieties, machine capacities and grain-handling profiles.
- Cross-year save semantics for harvests that cross the season boundary.
