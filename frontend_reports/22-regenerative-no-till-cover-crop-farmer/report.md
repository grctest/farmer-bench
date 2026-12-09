# The regenerative no-till / cover-crop crop farmer

## Verdict
**Playable with manual fallback.** The regenerative levers are now invokable: tillage policy and soil amendment are Guided chores, cover planting is a More Tools action, and entity fields render (field pickers, catalog ids as text) instead of disappearing. A no-till/cover/amendment cycle can be driven end to end; the soil-health surface, catalog pickers and work-window display are still missing.

## Player loop
- Read field, soil, crop guide and intercrop state; choose a no-till or strip-till policy and record a crop plan/budget.
- Order seed, plant the cash crop, interseed a companion cover, and apply compost/biochar/mycorrhiza/seed treatment.
- Scout, spray, fertilise and irrigate while tracking cover competition and amendment uptake.
- Terminate the cover for its nitrogen credit and residue, harvest the cash crop, store/dry if needed, and sell.
- Repeat a second cover cycle and verify multi-year soil effects persist.

## Required actions
- Orientation: `get_field_status`, `get_soil_status`, `get_crop_guide`, `get_intercrop_status`, `get_field_budget`, `get_weather_forecast`.
- Policy and plan: `set_tillage_system`, `record_crop_plan`.
- Inputs and planting: `order_input`, `plant_field`, `plant_intercrop`, `apply_soil_amendment`.
- Tending: `scout_field`, `spray_field`, `fertilise_field`, `irrigate_field`, `get_amendment_status`.
- Termination and harvest: `terminate_intercrop`, `start_work_order` (`operation=till` or other), `harvest_field`, `sell_spot`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
Guided now has `till` (`start_work_order operation=till`), `tillage` (`set_tillage_system`) and `amend` (`apply_soil_amendment`) in its catalog (`action-catalog.ts:53-62,147-164`). Field ids come from `context.fields`; `companionId` and `amendmentId` name catalog entries, not farm-state records, so they render as text (`schema-form.tsx:732-754`) and can still be refused by Manual's stage gate (`tool-schema.ts:106-108`). The 7-day forecast is in `TurnContext.weather.days` (`observation.ts:149-170`), but only Manual's WeatherCard renders it.

| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Read field/soil/intercrop state | Partial - Check a field; soil/intercrop via More Tools | Yes - read tools, output in Inbox | Generic job only | No soil-health or cover-status card |
| Set tillage system | Partial - tillage chore; `system` renders only if the schema marks it required or extra | Yes - full schema | Generic job only | No policy history or refusal explanation |
| Record plan / budget | Partial - More Tools | Yes - full schema | Generic job only | No budget-versus-ledger view |
| Plant cash crop | Yes | Yes | Generic job only | Crop list comes from the catalog |
| Plant cover companion | Partial - More Tools with typed `companionId` | Blocked when `companionId` is required with no records | Generic job only | No cover species catalog picker |
| Apply soil amendment | Partial - amend chore with typed `amendmentId` | Blocked when `amendmentId` is required with no records | Generic job only | No amendment catalog, price or cap preview |
| Amendment / intercrop status | Partial | Yes - read tools | Generic job only | Results are Inbox prose |
| Scout / spray / fertilise / irrigate | Yes | Yes | Generic job only | No cover-competition warning |
| Terminate cover | Partial - More Tools | Yes - field picker | Generic job only | No N-credit or residue preview |
| Harvest / sell | Partial - harvest yes; sell is Sell product | Partial - `sell_spot` with lot ids from inventory | Generic job only | No cover lot identity |

## Critical gaps
1. **No soil-health surface.** Soil, cover-crop, amendment and rotation state exist only in Inbox text; there is no tillage-policy history, residue/compaction readout or amendment-effect card.
2. **Catalog ids have no pickers.** `companionId` and `amendmentId` name catalog entries rather than farm-state records, so the records directory cannot supply options. Guided accepts typed ids, but Manual refuses to stage them when they are required entity keys with no options (`tool-schema.ts:106-108`).
3. **Tillage policy is only partly expressed.** The tillage chore submits the field plus `system` only when the schema marks it required or as an extra input (`action-catalog.ts:544-561`); there is no policy display or no-till refusal explanation.
4. **No work-window view in Guided.** The 7-day forecast is present in the context, but Guided renders only today's high/low in the HUD (`farm-summary.tsx:63-69`).
5. **No cover timeline or budget reconciliation.** Planting date, species, terminate date, N credit, amendment uptake and plan-versus-ledger variance are not shown.
6. **The records directory is bounded.** At 800 records, depth 8 and 200 per array (`records.ts:10-13`), later fields or lots can be truncated.
7. **Seed entry exists, opening scenarios do not.** New Farm accepts Seed, Blind seed and Horizon but no ruleset or opening scenario (`GameScreen.tsx:542-569`; `protocol.ts:516-531`).

## Recommended UX
- Add a **Soil health** card: tillage policy selector (no-till/strip-till/conventional), cover-crop timeline (planted, species, terminate date, N credit), amendment inventory and active effects, rotation strip.
- Give `plant_intercrop` a companion species picker from the intercrop catalog and `apply_soil_amendment` an amendment catalog picker with price and cap preview; expose these catalog lists through the context or a dedicated entity source.
- Render `get_intercrop_status`, `get_amendment_status` and `get_field_budget` as structured panels, not Inbox prose; keep raw payload behind a disclosure.
- Show the 7-day forecast and work windows in Guided for cover termination and spraying decisions.
- Add a plan-queue template "Cover crop cycle" (plant cash crop → interseed cover → terminate → harvest) with preview.
- Surface tillage refusal reasons inline with the enabling action.

## Priority
P2 - the cycle is playable; the regenerative levers lack only their dedicated surface and catalog pickers.

## Acceptance script
1. Start a Manual session and call `get_intercrop_status` and `get_amendment_status`; confirm they read in the Inbox.
2. Set a no-till policy from the Guided tillage chore (or Manual `set_tillage_system system=no_till`); confirm it persists and a till order is refused with a reason.
3. Plant a cover from More Tools with a typed `companionId`; confirm it is accepted or the error names the catalog id.
4. Apply an amendment from the Guided amend chore with a typed `amendmentId`; confirm the missing price/cap preview.
5. Plant the cash crop, tend it, terminate an existing cover, harvest and sell; confirm cash posts once.
6. Confirm Manual cannot stage a required entity key with no records even though the text input renders (regression case).
7. Repeat with a second cover cycle and check that multi-year amendment effects survive the year boundary.

## Core dependencies (out of scope)
- Every named tool is registered (`set_tillage_system`, `record_crop_plan`, `plant_intercrop`, `apply_soil_amendment`, `terminate_intercrop`, `get_intercrop_status`, `get_amendment_status`, ...); no core tool is missing.
- F22-01 (Medium) - `cropPlanLedgerVariance` matches postings by memo substring on `plan.fieldId`, miscounting plan variance - is core work, not a frontend fix.

## Post-pass update
- **What changed:** The first pass said `companionId` and `amendmentId` had no input surface and that the tillage button submitted no system value. The frontend now renders unknown entity keys as text, adds tillage and amendment chores to the Guided catalog, exposes every available tool in More Tools, wires the Shop and Crew panel, and accepts seed entry. The verdict moved from **Not playable** to **Playable with manual fallback**.
- **What still blocks it, frontend-fixable:** no soil-health card or cover timeline; catalog ids lack dedicated pickers; the Guided tillage dialog may still omit `system` when the schema does not mark it required; the 7-day forecast is not shown in Guided; no N-credit/residue preview.
- **What still blocks it, core dependencies:** F22-01 plan-variance matching. Catalog lists are core data; the UI needs a way to expose them.
