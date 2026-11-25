# Stage 6 — Production and sale

## Intent and design citations

`lat.md/crops.md#Crop development`, `#Yield and harvest`, `lat.md/crop-operations.md#Operation handlers`, `lat.md/livestock.md#Herds`, and `lat.md/events-markets.md#Markets and prices` define the production-to-inventory-to-cash path.

## End-to-end trace

| Dimension | Status | Current evidence |
|---|---|---|
| Public schema / registration | Works | `plant_field`, `spray_field`, `fertilise_field`, `harvest_field`, `manage_livestock`, `husbandry_task`, `sell_spot`, `sell_product`, `manage_storage`, `haul_load`, and `settle_elevator` are registered without an employed-worker predicate. |
| Availability | Works | Crop tools require field/crop/inventory context; livestock mutation tools appear once a herd exists. The canonical opening already has one 40-acre field and 60 layers (`src/farmbench/engine/scenario.ts:432`, `:141`). |
| Dispatcher route | Partial | Normal `W-owner` crop work routes through creation/activation/scheduler. Machine capability and owner capability bypasses remain (F02/F03/F04). |
| State mutation | Works | Planting creates a crop stand at completion; agronomy advances it; harvest mints a graded lot and settles nutrients (`src/farmbench/engine/crop-completion.ts:435`, `:739`). Livestock collect mints product lots; sales remove inventory and post cash. |
| Scheduler / capacity | Partial | Field operations consume the solo slot and post fuel/wear. Direct livestock chores bypass scheduler capacity, and the wrong machine can be bound. |
| Night settlement | Works | Agronomy, livestock, markets, machinery, labor, and finance run in canonical order. Stored lots age/spoil through their domain passes; owner-only Night domains are active. |
| Observation | Works with residuals | Fields expose stage, stress, moisture, establishment, and predicted flowering; herds expose reserves, care, welfare, withdrawal, and product. Saleable lots expose quotes and quality (`src/farmbench/engine/observe.ts:571`). The bad feed-tool hint remains F11. |
| Invariants | Works | Lot quantities, grades, crop quality, ledger balance, and sale state are validated. Caller-controlled sale prices are rejected/ignored. |
| Economics | Partial | `settledLotPriceCents` pays lot value/quality with a graded market floor (`src/farmbench/engine/market-sale-paths.ts:109`). Crop and egg cash are real, but machine fuel and ancillary income distort year profit. |
| 365-day feasibility | Works operationally, not profitably | The committed artifact records one harvested crop lot per seed and completed outcomes. It does not establish a positive strict farm-only year. |

## Crop path

1. `order_input` creates a paid, scheduled seed delivery; `pendingInputs` prevents premature planting.
2. `plant_field` creates a full-field order. With a machine/operator it activates; otherwise `bindRunnableCropWorkOrder` tries a free binding or queues.
3. The scheduler advances the order, posts fuel/wear, and `applyPlantCompletion` creates the stand with seed, soil, timing, variety, and establishment factors.
4. Agronomy advances GDD, water, nutrients, pests, and quality each tick.
5. `harvest_field` creates an order; completion checks maturity, computes yield/grade/moisture, mints a lot, and clears the annual stand.
6. Wet grain can be dried with `manage_storage action:'dry_batch'`; `sell_spot` rejects severe moisture with an actionable `manage_storage` hint.
7. `sell_spot` settles the explicit lot through `sellSpotLot`; `scheduleHaul:true` can schedule delivery when enforcement applies.

## Livestock path

1. The opening layer herd has feed inventory available but zero herd reserves.
2. `manage_livestock feed/water` consumes inventory and credits reserves/care.
3. The livestock tick consumes reserves, updates health, and accrues eggs.
4. `manage_livestock collect` mints egg inventory; `sell_product` removes it and posts `livestock_sales` cash.
5. Direct chores are real mutations, but they do not consume owner scheduler hours (F06), and every successful `manage_livestock` call records confined-space exposure (F15).

## What works

- Crop planting, development, harvest, lot creation, drying, and sale are wired end to end.
- The shipped driver now dries wet lots, retries elevator rejection, and uses `scheduleHaul:true` before crop sale (`src/farmbench/runner/scripted.ts:694`, `:717`). Prior S10 is FIXED.
- `ELEVATOR_REJECTED` names `manage_storage`, `dry_batch`, and a target moisture (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:319`). Prior S9 is FIXED.
- Livestock product pools, collection, sale gates, and cash settlement are real; caller price marks are rejected.
- Owner-only Night domain passes keep production-related seams alive without hired labor.

## Broken or missing

### F02 — High — harvest machine/fuel integrity

The driver passes the utility tractor to harvest, and activation accepts it because the fleet owns a combine. The lot is real, but fuel/wear are charged on the tractor basis and the combine/header are not exercised. This materially affects profit evidence.

### F06/F15 — High/Medium — direct production labor is uncounted or misclassified

Feeding, watering, collection, and inspection mutate real state but bypass owner hours. The same calls create false confined-space exposure. The operational cost and risk of the solo livestock path are therefore not faithful.

### F10 — Medium — contractor production is only partially real

Immediate contractor harvest/till work; several other services only record completion; future bookings never settle. A strict solo run must not use these paths, but their exposure is a benchmark boundary defect.

### F19 — Low — harvest logistics are advisory-only

`assignGrainCart` stores a starvation estimate, `bookCustomCrew` charges and stores a window, and `setStrawFate` stores a field choice (`src/farmbench/engine/harvest-logistics.ts:74`, `:111`, `:183`). No production caller uses cart risk, crew bookings, or straw fate; `strawFate` has no reader outside status/invariants. The tool description implies operational effects that do not exist.

## Exact fix direction

- Enforce the correct harvest/spray machine and implement chain before progress; charge fuel/wear to the equipment actually used.
- Feed direct livestock chores into the shared owner-hour ledger and make exposure action-aware.
- Either wire harvest-logistics records into harvest throughput/residue settlement or mark them explicitly advisory and stop charging for custom crews.
- Keep contractor use outside the strict solo run and fix/remove nonfunctional contractor paths separately.

## Stage verdict

**WORKS OPERATIONALLY, WITH MATERIAL ECONOMICS/RISK DEFECTS.** The solo path reaches sellable lots and cash, but the machine, labor, exposure, and logistics seams prevent those results from being a clean strict-solo proof.
