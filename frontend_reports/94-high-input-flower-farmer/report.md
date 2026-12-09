# The high-input premium flower farmer (protected, irrigated, contracted stems)

## Verdict
Playable with manual fallback: every premium-flower dependency is a separate Manual tool form, and Guided Farm has no transplant, greenhouse, fertigation, pollination, postharvest, or florist-contract action.

## Player loop
Raise transplants, build a protected structure, run nightly climate (vent/heat/closed), schedule irrigation and fertigation, scout and release beneficials, rent bloom pollination, take premium-grade cuts, cool lots, and fulfil florist contracts with standing and delivery windows. Each paid input must be shown to reach grade, yield, or settlement; otherwise it is pure cost. The player repeats the protected cycle and checks payback across a year boundary.

## Required actions
- Orient: `get_protected_structure_status`, `get_climate`, `get_field_status`, `get_observation`, `get_profit_levers`.
- Propagation: `raise_transplants`, `plant_transplants`.
- Protection: `build_protected_structure`, `manage_greenhouse` (`enable`, `climate` with `vent`/`heat`/`closed`).
- Water and fertility: `schedule_irrigation`, `schedule_fertigation`, normal work-order completion.
- Pollination: `assess_hive_siting`, `manage_bees` (offers, accept_contract, plan_move, place), `release_beneficials`.
- Cut and finish: `harvest_field`, `build_postharvest_line`, `process_harvest_lot`, `manage_storage` `hold_flowers`.
- Sell and contract: `sell_direct`, `sign_specialty_contract`, `file_specialty_document`, `settle_specialty_contract`, `get_market_standing`.
- Advance: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Transplant propagation | None | Yes — `raise_transplants`, `plant_transplants` | Job only | No batch dating/expiry or cell/capacity display; `cropId` picker exists, batch id is free text |
| Build protection | None | Yes — `build_protected_structure` | Job only | `structureId` free text; no structure card, footprint, or capital/NAV preview |
| Climate control | None | Yes — `manage_greenhouse` with a free-text `action` and typed `vent`/`heat`/`closed` values | Job only | No vent/heat/closed control panel, no humidity or energy readout |
| Irrigation / fertigation | Partial — "Irrigate a field" only | Yes — `schedule_irrigation`, `schedule_fertigation` | Job only | Scheduling (vs one-off watering) is absent from Guided; no weather-window hint in the form |
| Bloom pollination | None | Yes — `assess_hive_siting`, `manage_bees` | Job only | No hive/bloom calendar, no colony count, no spray-risk warning in the UI |
| Premium cut | Yes — "Harvest a field" | Yes | Job only | No grade or premium-vs-standard feedback |
| Grade / cool | None | Yes — line, process, hold | Job only | Lot ids free text; no cooler capacity or shelf life |
| Florist contracts | None | Yes — sign/file/settle, standing read | Job only | No contract board, delivery windows, or standing display; contract ids free text |
| Weather work windows | Partial — HUD weather line | Yes — WeatherCard with 7-day outlook | Job only | No link from weather to spray/irrigation windows |
| Cost / payback | HUD cash/debt/NAV | Cash/debt/NAV badges | Job output | No energy, structure, or payback breakdown |

## Critical gaps
1. **No premium-flower control room.** The six capital-intensive subsystems each live in a different corner of a several-hundred-tool Manual browser; there is no screen that shows structure status, climate, irrigation, pollination, cooler, and contracts together.
2. **The Guided catalog stops at generic field work.** No transplant, structure, greenhouse, schedule, hive, postharvest, or contract action exists (`action-catalog.ts:41-337`).
3. **Status is read-only and buried.** `get_protected_structure_status` and `get_climate` results go to the Inbox; nothing in the HUD shows covered acres, humidity, frost buffer, or energy.
4. **Contract execution is blind.** `sign_specialty_contract`, `file_specialty_document`, and `settle_specialty_contract` are forms with no standing, delivery-window, or fulfilment status panel.
5. **Lot and structure ids are free text.** Entity pickers cover fields, herds, work orders, machines, workers, housings, crops, and products only (`PlayScreen.tsx:239-274`).
6. **The Shop is unreachable**, so premium inputs cannot be browsed or priced from the UI.

## Recommended UX
- Build a **Premium flower control room** for Guided Farm with status cards and actions for: Propagation, Protected climate, Irrigation/fertigation, Pollination, Postharvest/cooling, and Contracts. Each card reads its existing status tool and offers the relevant existing actions.
- **Climate card:** vent/heat/closed segmented control, target temperature, humidity, frost buffer, energy cost today, and a fault indicator with a Service action.
- **Irrigation card:** schedule builder showing water/fert rates, weather work windows, and label/REI gates; reuse the WeatherCard.
- **Pollination card:** hives required vs placed, bloom state, spray-hive risk, and contract offers/placement.
- **Contracts card:** active contracts, delivery windows, standing, documents filed, and settle action.
- **Payback card:** structure capital, nightly energy, irrigation, pollination, labour, cooling, spoilage, and revenue to date.
- Add `structureId`, `contractId`, `batchId`, and `lotId` entity pickers sourced from the live context.
- Fix the Shop trigger and surface seedling/input prices.

## Priority
- **P1:** control room with climate, irrigation, pollination, and contracts; these are the paid inputs that define the persona.
- **P1:** lot/structure/contract pickers and the Shop trigger.
- **P2:** payback and energy attribution.

## Acceptance script
1. Start a 365-day farm. Confirm Guided Farm has no transplant, structure, greenhouse, hive, or contract chore.
2. In Manual mode, raise and plant a transplant batch. Confirm batch ids are typed by hand and no expiry is shown.
3. Build a protected structure and enable climate; set `vent`, then `heat`, then `closed`. Confirm each result is only visible as a tool envelope.
4. Schedule irrigation and fertigation; compare with the one-off "Irrigate a field" Guided action.
5. Run `assess_hive_siting`, then `manage_bees` offers/accept. Confirm no colony or bloom view exists.
6. Harvest, process, hold, and sell a premium lot direct. Confirm lot ids had to be copied from earlier results.
7. Sign a specialty contract, file its document, and settle it. Confirm no UI shows standing, window, or settlement status beyond the last tool result.
8. Cross a year boundary and confirm no payback view exists.

## Core dependencies (out of scope)
- **AUD-02:** `floweringHeatGroup`/`FLOWERING_HEAT_RULES` have no flower key, so tuned bloom climate is only generically weighted. Needs a core change in `src/farmbench/engine/crop-zones.ts`.
- If a premium flower grade table or cooler NAV bucket is still absent at its core owner, that is a core dependency; the frontend cannot manufacture it.
