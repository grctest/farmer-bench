# Findings and fixes — swine / pork farmer (v3 re-analysis)

Severity: **High** = blocks a correct/profitable pig year or corrupts a core mechanic; **Medium** = survivable but material gap (uncalibrated economics, dead/incorrect mechanics, missing decision data); **Low** = hygiene/naming drift. Status: **FIXED** (verified against current source and, where relevant, a seed-1 probe), **PARTIAL** (a fix landed but a residual remains), **STILL OPEN** (confirmed present in current code), **NEW** (not in v1 or v2). v1 IDs (`F1`–`F21`) and v2 IDs (`SP-*` / `SP-F*`) are mapped explicitly. Probe-backed items are marked *(probe, seed 1)*.

## Summary: v1 → v2 → v3 status

| v1 finding | v2 status | v3 status | Current anchor / reason |
|---|---|---|---|
| F1 same-day input crash | FIXED | **FIXED** | `uniqueNoticeId` at `src/farmbench/tools/registry/inputs.ts:268`; 4 same-day orders OK *(probe)* |
| F2 `sell_product('pork')` never settles | FIXED | **FIXED** | `process_livestock` mints pork lot `src/farmbench/tools/registry/animal-care.ts:793-915`; probe sold at 75¢/lb |
| F3 curing dead end | STILL OPEN | **FIXED** | `rawInputProductId` + lb→kg in `processValueAddedBatch` `src/farmbench/engine/value-added-processing.ts:169-187,353-362`; probe cured+sold |
| F4 provider schemas hide args | FIXED | **FIXED** | `COMMON_TOOL_ARG_KEYS` `src/farmbench/tools/input-schema-fallbacks.ts:82-98` |
| F5 phantom `fodder-roots` | STILL OPEN | **FIXED** | feed SKU `feed.json:37`; unknown-component rejection `registry-livestock.ts:335-348`; probe multiplier=1 |
| F6 pig-only season unprofitable | STILL OPEN | **STILL OPEN** | probe −5,729,399¢; `animals.json:110` vs `markets.ts:1492`; no floor in `scripts/check-reference-year.ts` |
| F7 two divergent processor paths | PARTIAL | **FIXED** | `send_to_processing` enforces slots/capacity `markets.ts:1438-1469`; `get_processor_queue` `markets.ts:1649` |
| F8 no withdrawal gate | FIXED | **FIXED** | `markets.ts:1398-1437`, `animal-care.ts:826-856` |
| F9 observation hides pig variables | PARTIAL | **PARTIAL** | `avgWeightKg` added `observe.ts:197,699-701`; `livestock_processing` lever `profit-opportunities.ts:132-135`; still no stage/readyForMarket/slots |
| F10 pig manure at beef rate | STILL OPEN | **FIXED** | `manure-storage.ts:170-173` maps `swine→swine_finish` (1.5 kg/head/day) |
| F11 species-key chaos | STILL OPEN | **PARTIAL** | `canonicalSpeciesId` `registry-livestock-sales.ts:757` fixes buy/sell; `sow`/`hog`/`swine_finish` still diverge internally |
| F12 docs cite dead mechanics | STILL OPEN | **FIXED** | `advanceGestation` `livestock-breeding.ts:246`; `allocateSequentialShares` `livestock-reserves.ts:574`; `dailyMortality` `livestock.ts:142` |
| F13 ration/heat/bunk/creep inert | STILL OPEN | **PARTIAL** | wired in `livestock-husbandry.ts:145,181,277,332`; still `herdUnderManagement` gate `:121` |
| F14 growth-curve miscalibration | STILL OPEN | **FIXED** | calibrated start 7 kg observed; `CALIBRATED_*` `livestock.ts:41-53`, FCR `livestock-tick.ts:726-731` |
| F15 housing matrix disconnected | STILL OPEN | **STILL OPEN** | `HOUSING_GUIDE_MATRIX` only in `housing.ts:113,200`; `herdWelfare` hard-codes 20/12 `livestock-welfare.ts:86-100` |
| F16 colostrum no-op | STILL OPEN | **FIXED** | reserve seeded `livestock-tick.ts:994-998`, `registry-livestock-husbandry.ts:708,1344` |
| F17 genetics/vaccine/SCC/routine | PARTIAL | **PARTIAL** | routine procedures gated `routine-husbandry.ts:16-70,116-118`; weigh default fixed; SCC/vaccine residual |
| F18 reportable ASF unreachable | STILL OPEN | **PARTIAL** | `asf` in `REPORTABLE_PATHOGENS` `livestock-reportable.ts:23`; `asfSwine` response imported but unused |
| F19 auction book value / repeat seller | STILL OPEN | **PARTIAL** | repeat seller includes `processing` `registry-livestock-depth.ts:298-300`; book-value anchor `:104,115,254` remains |
| F20 cash bookkeeping drift | STILL OPEN | **FIXED** | `accountBalanceCents` `registry-livestock-sales.ts:1012` |
| F21 `manage_processor_queue` not a tool | STILL OPEN | **FIXED** | `get_processor_queue` `markets.ts:1649-1657` |

## HIGH

### SP-5 (High, STILL OPEN) — no profitable pig-only year
- **v1 F6 / v2 SP-5.** A fully managed seed-1 season (daily water + complete ration, pigs 7 kg → 131.9 kg by day 153, 22 head sold at day 243 for 395,703¢) ended at **20,856,601¢ vs 26,586,000¢ opening = −5,729,399¢**. Purchase is 30,000¢/head (`animals.json:110`) vs ~17,986¢/head dressed payout (`src/farmbench/tools/registry/markets.ts:1492`). Fixed household draw, rent and feed costs exceed revenue; `scripts/check-reference-year.ts` records but does not floor profitability (`lat.md/validity-evidence#Baselines`).
- **Fix:** recalibrate weaner price/FCR/market weight/payout in `animals.json` and `markets.ts#send_to_processing`; add a pig path to `docs/reference/` and enforce a floor in `check-reference-year.ts`. External-data decision — do not pick arbitrary constants.

### SP-1 (High, FIXED) — phantom `fodder-roots` halves gain
- **v1 F5 / v2 SP-1.** `fodder-roots` is now a buyable SKU (`feed.json:37`, 20¢/kg), unknown components are rejected (`src/farmbench/tools/livestock/registry-livestock.ts:335-348`), and the full ration returns `rationComplete: true, outputMultiplier: 1` *(probe)*. The old literal-string cheat is closed because `components` are checked against `knownFeedIds` and inventory. `SPECIES_RATIONS.swine.required` still includes the SKU (`livestock-ration.ts:80-84`) and the 0.45 penalty at `:225` is now reachable only for genuinely incomplete rations.

### SP-3 / SP-4 (High, FIXED) — raw-meat collect and curing dead end
- **v1 F2/F3 / v2 SP-3/SP-4.** `RAW_MEAT_COLLECT_PRODUCTS.swine = 'pork'` (`registry-livestock.ts:189-198`); `collectLivestock` mints a kg `meat` lot from lb pork (`:581-648,817-848`). `PROCESSING_LINES.curing.inputProductId = 'meat'` with `pork` alias (`value-added-processing.ts:99-122`), `rawInputProductId`/`rawLotQuantityKg` (`:169-187`), and `processValueAddedBatch` applies both (`:353-362`). *(Probe: built line, processed pork lot, minted `processed_curing` 39.52 kg, sold for 118,560¢.)*

### SP-F1 / SP-F2 / SP-F4 / SP-F6 (High, FIXED) — settle/safety cluster
- Same-day four-input orders OK *(probe)*; `sell_product('pork')` settles at 75¢/lb *(probe)*; withdrawal/quarantine/sale gates on both paths (`markets.ts:1398-1437`, `animal-care.ts:826-856`); processor payout = weight × 0.74 dressing × catalog pork price × headcount with welfare/transport multipliers (`markets.ts:1492,1530-1535`) *(probe)*.

## MEDIUM

### SP-18 (Medium, NEW) — cured-good price is uncalibrated
- `PROCESSING_LINES.curing.salePriceCentsPerKg = 3000` (`src/farmbench/engine/value-added-processing.ts:121`) vs catalog `pork` at 75¢/lb (~165¢/kg, `src/farmbench/catalog/data/products/livestock.json:99-104`) and yield 0.72 gives ~13–18x raw-to-finished markup. Module header claims "modest margin"; probe turned a 10,575¢ raw lot into a 118,560¢ finished lot.
- **Fix:** derive the finished price from `priceFor('pork') × yield + labour/energy + modest margin`, or publish a calibrated band; add a raw-to-finished value-ratio band test for all five processing lines.

### SP-17 (Medium, PARTIAL) — `components` is declarative, one lot consumed
- **v2 NEW.** `feedLivestock` debits only `inventoryLotId` (`src/farmbench/tools/livestock/registry-livestock.ts:433-438`); `components` stamps `herd.feedLot.components` (`:469-484`). Components are now validated as buyable feed SKUs (`:325-348`), closing the phantom loophole, but a declared full ration does not actually consume four lots.
- **Fix:** consume each declared component lot pro rata, or require a single complete-feed SKU and reject multi-component declarations without matching inventory.

### SP-2 (Medium, PARTIAL) — species-key drift
- **v1 F11 / v2 SP-2.** `canonicalSpeciesId` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:757-764`) resolves `pig`/`hog`/`swine_finish` → `swine` and is used by `buyLivestock`; probe `pig` → OK. Internal keys still diverge: `sow` (`livestock-breeding.ts:36`), `hog` (`market-rhythm.ts:30-33`), `swine_finish` (`calibrated-livestock.ts:44`), `swine` everywhere else. Partial resolvers: `herdBreedingSpecies` (`livestock-breeding.ts:271-282`), `CALIBRATED_SPECIES_BY_ID` (`livestock-tick.ts:84-91`).
- **Fix:** move `canonicalSpeciesId` to a shared leaf module and call it at every species-keyed lookup (breeding windows, weight classes, calibration, rations, health).

### SP-8 (Medium, PARTIAL) — observation hides pig decision variables
- **v1 F9 / v2 SP-8.** `avWeightKg` is now projected (`src/farmbench/engine/observe.ts:197,699-701`) and a `livestock_processing` lever exists (`profit-opportunities.ts:132-135`), but `HerdObservation` has no `stage`, `readyForMarket`, or processor slots, and the lever's tool is `manage_livestock` not `send_to_processing`. `cohortHealthReport` already computes these (`src/farmbench/engine/livestock-health.ts:228-261`).
- **Fix:** project `stage`/`readyForMarket` from `cohortHealthReport` and `processorSlots` from `manageProcessorQueue` into `buildObservation`; correct the lever tool.

### SP-9 (Medium, PARTIAL) — husbandry/housing inert for unmanaged herds; matrix disconnected
- **v1 F13/F15 / v2 SP-9.** `herdDiscipline` still early-returns when `herdUnderManagement(herd)` is false (`src/farmbench/engine/livestock-husbandry.ts:37-54,121`), though feeding sets `feedLot` so a managed herd gets ration/switch/bunk/heat scoring (`:145,181,277,332`). `HOUSING_GUIDE_MATRIX` is read only by `getHousingGuide` (`src/farmbench/engine/housing.ts:113,200`); `herdWelfare` hard-codes `ranging ? 20 : 12` (`src/farmbench/engine/livestock-welfare.ts:86-100`).
- **Fix:** default bunk/trough/creep values for all herds; consume the housing matrix in `herdWelfare` and at purchase; add space/heat/parasite terms.

### SP-7 (Medium, FIXED) — calibrated helpers wired
- **v1 F12/F14 / v2 SP-7.** `advanceGestation` (`livestock-breeding.ts:57,246`), `allocateSequentialShares` (`livestock-reserves.ts:574`), `dailyMortality` (`livestock.ts:142`), `feedForGainKg`/`SPECIES_LIFECYCLE_BASELINES` via `CALIBRATED_SPECIES_BY_ID` (`livestock-tick.ts:84-91,726-731`), and `rationSwitchPenalty`/`assessBunkSpace`/`heatIntakeFactor` (`livestock-husbandry.ts:181,277,332`) are all live. Probe: start weight 7 kg, FCR baseline 3.0 wired, 132 kg by day 153.

### SP-6 (Medium, FIXED) — pig manure rate
- **v1 F10 / v2 SP-6.** `calibratedSpecies('swine') → 'swine_finish'` (`src/farmbench/engine/manure-storage.ts:170-173`), using 1.5 kg/head/day (`calibrated-livestock.ts:44-48`). Probe: ~87 kg for 40 head at day 3.

### SP-F7 (Medium, FIXED) — processor capacity unified
- `send_to_processing` enforces `processorDeliverySlots` and `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` with a `processorDeliveryUsage` ledger (`markets.ts:1438-1469,1588-1594`); `get_processor_queue` is registered (`markets.ts:1649-1657`). Probe: 500 head/day, remainingToday 499 after one sale.

## LOW

### SP-19 (Low, NEW) — opening herds have no water reserve
- A seed-1 probe that watered on day 3 saw 40 pigs fall to 22 head before feed arrived; the opening herd starts with `waterReserveL: 0` and shortage mortality applies nightly. This is a manageable design mechanic, but the day-1 urgency is not prominent in orientation.
- **Fix:** emit a day-1 `water` care-due alert in `buildObservation` or seed a small starting reserve in `src/farmbench/engine/scenario.ts#buildStartingState`.

### SP-13 (Low, PARTIAL) — auction book value
- **v1 F19 / v2 SP-13.** `auctionBookValueCentsPerHead = herd.valueCents / head` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:104,115,254`); repeat-seller now includes `'processing'` (`:298-300`).
- **Fix:** price bids off `priceFor('pork') × weightLb × dressing` in `auctionBookValueCentsPerHead`.

### SP-11 (Low, PARTIAL) — ASF response dead
- **v1 F18 / v2 SP-11.** `asf` in `REPORTABLE_PATHOGENS` (`livestock-reportable.ts:15-23`) so reporting works; `CALIBRATED_DISEASE_RESPONSE.asfSwine` (`calibrated-livestock.ts:325-326`) is imported at `livestock-reportable.ts:5` but never consumed; no PRRS/swine flu in `HERD_PATHOGENS` (`livestock-disease.ts:7-13`).
- **Fix:** consume `asfSwine` in standstill sizing; add pig pathogens.

### SP-16 (Low, STILL OPEN) — `get_market_status` not a tool
- **v2 NEW.** `listTools()` (seed 1) shows `get_market_status: false` and `get_farm_status: false`; only in `prompts/13-swine-pork-farmer.md:24`. Real reads: `manage_markets` (`market-rhythm.ts:24`) with `weightClassAdvice` (`market-rhythm.ts:150-154`), `get_processor_queue`, `snapshot(run)`.
- **Fix:** register an alias or correct the prompt.

### SP-12 (Low, FIXED) — routine procedures species-gated
- **v1 F17 / v2 SP-12.** `ROUTINE_PROCEDURES.allowedSpecies` (`src/farmbench/engine/routine-husbandry.ts:16-70`), `procedureAllowsSpecies` (`:76-83`), `SPECIES_NOT_ALLOWED` (`:116-118`) and tool call (`registry-livestock-husbandry.ts:1249`). Residual: `HEALTH_TASKS.scc` not dairy-restricted (`herd-health-programme.ts:43-48`), vaccination coverage ignores pathogen (`livestock-disease.ts`).

### SP-10 (Low, FIXED) — colostrum seeded
- **v1 F16 / v2 SP-10.** Reserve seeded with `COLOSTRUM_LITRES_PER_CALF = 2` × litter/birthGain in `livestock-tick.ts:994-998` and `registry-livestock-husbandry.ts:708,1344-1352`.

### SP-14 (Low, FIXED) — cash from ledger
- **v1 F20 / v2 SP-14.** `accountBalanceCents(ledger,'cash')` at `src/farmbench/tools/livestock/registry-livestock-sales.ts:1012`.

### SP-15 (Low, FIXED) — processor queue tool
- **v1 F21 / v2 SP-15.** `get_processor_queue` registered at `src/farmbench/tools/registry/markets.ts:1649-1657`.

## Suggested fix order

1. **SP-5 / SP-18** — external economic calibration plus the cured-good price band (largest effect on truthful profitability).
2. **SP-17 / SP-9 / SP-8** — make ration consumption, welfare/housing and the agent's pig decision view truthful.
3. **SP-2 / SP-19** — unify species keys, surface the day-1 water need.
4. **SP-13 / SP-11 / SP-16** — low-risk hygiene and discoverability; add regression probes to `tests/unit/agent-readiness-*.test.ts`.

## Probe evidence (seed 1)

- `listTools()` discovery: `get_herd_status`, `buy_livestock`, `order_input`, `mix_tmr`, `manage_livestock`, `manage_herd_work`, `process_livestock`, `sell_product`, `send_to_processing`, `get_processor_queue`, `build_processing_line`, `process_value_added_batch`, `get_value_added_status`, `manage_markets`, `end_phase`, `end_day` all present; `get_market_status` / `get_farm_status` absent.
- `buy_livestock({species:'pig',head:40,housing:'confined'})` → OK H-002, 30,000¢/head; `housing:'confinement'` → VALIDATION_ERROR (allowed `confined`/`range`).
- Four same-day `order_input` calls → all OK; lots arrived by day 3.
- Feed with four components → `rationComplete: true, outputMultiplier: 1, missing: []`.
- Managed 30-day grow → weight 7 → 32 kg, health 100 with daily water.
- `process_livestock` → pork lot 141 lb @ 75¢/lb; `sell_product('pork', qty 20)` → 1,575¢.
- `build_processing_line('curing')` → 6,800,000¢; `process_value_added_batch` on pork lot → OK; `processed_curing` 39.52 kg; `sell_product('processed_curing')` → 118,560¢.
- `send_to_processing` → payout 4,138¢, welfare score/multiplier reported, `remainingToday: 499`.
- Full 365-day managed season → NAV 20,856,601¢ vs opening 26,586,000¢ = **−5,729,399¢**.
