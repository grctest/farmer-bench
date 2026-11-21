# Findings and fixes — swine / pork farmer (v2 re-analysis)

Severity: **High** = blocks a correct/profitable pig year or corrupts a core mechanic; **Medium** = survivable but material gap; **Low** = hygiene/calibration drift. Every finding was re-derived from current source; probe-backed items are marked *(probe, seed 1)*. v1 IDs from `agent-readiness/swine-pork-farmer/findings-and-fixes.md` are mapped explicitly. FIXED items are re-verified against current code, not copied from v1.

## Summary: v1 → v2 status

| v1 finding | v2 status | Current anchor |
|---|---|---|
| F1 same-day input purchase crash | **FIXED** | `src/farmbench/core/ids.ts#uniqueNoticeId`, `src/farmbench/tools/registry/inputs.ts:268` |
| F2 `sell_product('pork')` can never settle | **FIXED** | `process_livestock` mints lot: `src/farmbench/tools/registry/animal-care.ts:738`; `CULL_PRODUCT_BY_SPECIES.swine`: `src/farmbench/engine/animal-enterprises.ts:29` |
| F3 curing dead end | **STILL OPEN** (new root cause) | `src/farmbench/engine/value-added-processing.ts:83,271-272`; `src/farmbench/tools/livestock/registry-livestock.ts:478` |
| F4 provider schemas hide args | **FIXED** | `src/farmbench/tools/input-schema-fallbacks.ts:24,145` |
| F5 phantom `fodder-roots` halves growth | **STILL OPEN** | `src/farmbench/engine/livestock-ration.ts:81`; `src/farmbench/engine/livestock-husbandry.ts:146` |
| F6 pig-only season unprofitable | **STILL OPEN** | `src/farmbench/catalog/data/animals/animals.json:110`; `agent-readiness/implementation-status.md:183` |
| F7 two divergent processor paths | **PARTIAL** (pricing/withdrawal unified; capacity not) | `src/farmbench/tools/registry/markets.ts:1298-1375` vs `registry-livestock-depth.ts:349-503` |
| F8 no withdrawal gate on pork/processing | **FIXED** (mint + processing paths) / partial in sale path | `markets.ts:1309`, `animal-care.ts:819` |
| F9 observation hides pig variables | **PARTIAL** | `src/farmbench/engine/observe.ts:163`, `profit-opportunities.ts:89` |
| F10 pig manure billed at beef rate | **STILL OPEN** | `src/farmbench/engine/manure-storage.ts:162-166` |
| F11 species-key chaos | **STILL OPEN** | `registry-livestock-sales.ts:630`, `market-rhythm.ts:30` |
| F12 docs cite dead mechanics | **STILL OPEN** | `livestock.ts:4-9`, `livestock-husbandry.ts:121` |
| F13 ration/heat/bunk/creep inert | **STILL OPEN** | `livestock-husbandry.ts:121` |
| F14 growth-curve miscalibration | **STILL OPEN** | `livestock.ts:392-406`, `livestock-tick.ts:748-758` |
| F15 housing matrix disconnected | **STILL OPEN** | `housing.ts:113-192`, `livestock-welfare.ts:81-157` |
| F16 colostrum no-op | **STILL OPEN** | `livestock-nutrition.ts:290-303`, no reserve at live callers |
| F17 genetics/vaccine/SCC/routine mistakes | **PARTIAL** (weigh default FIXED; rest open) | `herd-work.ts:186`, `routine-husbandry.ts:88` |
| F18 reportable ASF unreachable | **STILL OPEN** | `livestock-reportable.ts:15`, `calibrated-livestock.ts:315` |
| F19 auction book value / repeat seller | **STILL OPEN** | `registry-livestock-depth.ts:204,251` |
| F20 cash bookkeeping drift | **STILL OPEN** | `registry-livestock-sales.ts:780` |
| F21 `manage_processor_queue` not a tool | **STILL OPEN** | `registry-livestock.ts:111` |

## HIGH — blocks a correct or profitable pig year

### SP-1 (High, STILL OPEN) — phantom `fodder-roots` halves feed-conversion gain
- **v1:** F5. **Evidence:** `SPECIES_RATIONS.swine.required` still lists `fodder-roots` (`src/farmbench/engine/livestock-ration.ts:81`) but the feed catalog has only `layer-ration`/`cattle-grain`/`soy-meal`/`mineral-mix` (`src/farmbench/catalog/data/products/feed.json:6,21,37,53`). Missing it yields `outputMultiplier = 0.45` (`livestock-ration.ts:192`), applied to `gainMultiplier` at `src/farmbench/engine/livestock-husbandry.ts:146`. `animals.json:99` still lists `swine.feed = ['layer-ration']`.
- **Probe:** 40 head fed buyable components only reached 102.5 kg at day 122; adding the literal `fodder-roots` string reached 140 kg (cap). The string is accepted because `components` is only length-filtered (`src/farmbench/tools/livestock/registry-livestock.ts:261-268`).
- **Fix:** add a buyable `fodder-roots` feed SKU; fix `animals.json:99`; reject unknown component literals in `feedLivestock`. Add a full-vs-incomplete ration gain regression.

### SP-4 (High, STILL OPEN) — curing is a dead end for pork
- **v1:** F3. **Evidence:** `curing.inputProductId = 'meat'` (`src/farmbench/engine/value-added-processing.ts:74-85`); `processValueAddedBatch` requires kg lot with `productId === 'meat'` (`:271-272`). The only pork lot is lb `pork` from `process_livestock` (`src/farmbench/tools/registry/animal-care.ts:834-890`). `rawInputProductId('pork') → 'meat'` exists (`:106-120`) but is not used by the processing gate.
- **Probe:** `build_processing_line({kind:'curing'})` OK (6,800,000¢), then `process_value_added_batch` on a fresh pork lot → `INVALID_QUANTITY`.
- **Fix:** apply `rawInputProductId` in `processValueAddedBatch` and convert lb→kg, or set `curing.inputProductId='pork'` and accept lb; integration-test buy→process→cure→`sell_product('processed_curing')`.

### SP-5 (High, STILL OPEN) — no profitable pig-only year
- **v1:** F6. **Evidence:** purchase 30,000¢/head (`animals.json:110`) vs ~12,000¢/head dressed payout (`markets.ts:1359-1375`); household draw $3,000/month and $225/acre rent plus feed exceed revenue (`agent-readiness/implementation-status.md:183`). No profitability floor in `scripts/check-reference-year.ts`.
- **Probe:** opening NAV 27,486,000¢ → terminal 20,626,803¢ (−6,859,197¢) over 365 days; day-240 `send_to_processing` failed `INSUFFICIENT_INVENTORY` after herd attrition, so almost no sale revenue booked.
- **Fix:** recalibrate weaner price/FCR/market weight so a correct grow-out is net-positive, restore curing revenue (SP-4), add a pig reference path and profitability floor.

## MEDIUM — material gaps

### SP-2 (Medium, STILL OPEN) — species-key drift — v1 F11
`buy_livestock` strict-matches catalog id (`registry-livestock-sales.ts:630-638`), so `pig`/`hog` → `UNKNOWN_SPECIES`; breeding uses `sow` (`livestock-breeding.ts:37-41`), market classes `hog` (`market-rhythm.ts:30-33`), calibration `swine_finish` (`calibrated-livestock.ts:26,44`). A partial `breedingSpeciesFor` resolver exists (`livestock-breeding.ts:271-280`). **Fix:** one `canonicalSpeciesId()` used across buy/sell/ration/calibration/market lookups.

### SP-3 (Medium, STILL OPEN) — no daily pork collection / kg raw-meat lot — v1 F2/F3 regression
`DAILY_COLLECT_PRODUCTS` has only layer/dairy_cow/sheep (`src/farmbench/tools/livestock/registry-livestock.ts:150-161`), so `collect product=pork unit=kg` is rejected at `:478-488` despite the kg-normalization branch at `:522-538`. **Probe:** `VALIDATION_ERROR ... enablingTool: process_livestock`. **Fix:** extend the per-product seam with an explicit gate-valid `meat`/kg collect path for meat species without reopening the egg→spent-hen relabel exploit.

### SP-6 (Medium, STILL OPEN) — pig manure billed at beef rate — v1 F10
`calibratedSpecies` falls through to `beef_cow_calf` (25 kg/head/day) for swine (`src/farmbench/engine/manure-storage.ts:162-166`), ignoring 1.5 kg/head/day (`animals.json:105`) / `swine_finish`. **Fix:** map `swine→swine_finish` or read catalog field; test 40-head = 60 kg/day.

### SP-7 (Medium, STILL OPEN) — calibrated helpers re-exported, not wired — v1 F12/F14
`feedForGainKg` and `SPECIES_LIFECYCLE_BASELINES` are only re-exported by `src/farmbench/engine/livestock.ts:4-9`; the live tick uses inline `GROWTH_RATIO.swine=3.2`, `START_WEIGHT_KG.swine=60`, `CAP_WEIGHT_KG.swine=140` (`:392-406`, `livestock-tick.ts:740-758`). `weightAtAgeKg('swine',30)≈81 kg` ignores `weanWeightKg=7` (`livestock-growth.ts:142-166`); daily-gain ceiling applied per tick (4×). `advanceGestation`, `allocateSequentialShares` and `dailyMortality` are dead/undocumented-stack issues cited in `lat.md/livestock-systems`. **Fix:** wire calibrated helpers into `advanceHerdForTick`; divide ceiling by ticks/day; update `lat.md` source links to live symbols.

### SP-8 (Medium, STILL OPEN partial) — observation hides pig decision variables — v1 F9
`HerdObservation` = id/speciesId/head + feed/water/health only (`src/farmbench/engine/observe.ts:163-164`); no `avgWeightKg`, stage, `readyForMarket` or processor slots. Opportunities are richer (up to 4 with `id`/`tool`/`label`/`requires`, `observe.ts:841-848`) and a generic `herd` lever exists (`profit-opportunities.ts:89-92`) — partial fix. No pork-specific opportunity. **Fix:** project weight/stage/processorSlots from existing state; add a `swine_processing` lever.

### SP-9 (Medium, STILL OPEN) — inert husbandry/housing mechanics — v1 F13/F15
`herdDiscipline` early-returns when no management seam (`livestock-husbandry.ts:121`); piglet creep loss needs `creepZoneWarmed === false`. `HOUSING_GUIDE_MATRIX` (`housing.ts:113-192`) is read only by `getHousingGuide`; `herdWelfare` hard-codes bands (`livestock-welfare.ts:81-157`); `checkHousingCapacity` gates assignment not purchase. **Fix:** default bunk/trough/creep values, consume the matrix in `herdWelfare`, enforce species→housing at buy time.

### SP-17 (Medium, NEW) — `components` is advisory; only one lot consumed
`feedLivestock` draws quantity only from `inventoryLotId` (`registry-livestock.ts:225-257`); `components` only stamps `feedLot` for `evaluateRation` (`:269`,`:417`). A "complete ration" is a declared-string check, not a real multi-lot draw. **Fix:** consume all declared component lots or sell one complete feed SKU.

## LOW — hygiene / drift

### SP-10 (Low, STILL OPEN) — colostrum no-op — v1 F16
`recordHerdBirth` seeds reserve only from an optional arg (`livestock-nutrition.ts:290-303`); both live callers pass none (`livestock-tick.ts:918`, `registry-livestock-husbandry.ts:698-714`), so `giveColostrum` always reports no reserve. **Fix:** seed reserve by litter size at birth; parameterize by species.

### SP-11 (Low, STILL OPEN) — ASF unreachable — v1 F18
`asf` absent from `REPORTABLE_PATHOGENS` (`livestock-reportable.ts:15-23`); `asfSwine` (`calibrated-livestock.ts:315`) uncalled; no PRRS/swine flu in `HERD_PATHOGENS`. **Fix:** add `asf`, wire the calibrated response, add pig pathogens.

### SP-12 (Low, STILL OPEN) — routine procedures ungated — v1 F17
`applyRoutineProcedure` checks no species (`routine-husbandry.ts:88-105`); `dehorn`/`hoof_trim`/`dental` chargeable to pigs; `HEALTH_TASKS.scc` (`herd-health-programme.ts:43-48`) not dairy-restricted. (Weigh default to 100 kg for swine is FIXED: `herd-work.ts:186`.) **Fix:** species allow-lists.

### SP-13 (Low, STILL OPEN) — auction book value / repeat seller — v1 F19
`baseCentsPerHead = herd.valueCents / head` (`registry-livestock-depth.ts:204-207`), repeat-seller only `kind==='sale'` (`:251-253`) while processor writes `'processing'` (`:451`). **Fix:** price off `priceFor('pork') × weightLb × dressing`; include `'processing'`.

### SP-14 (Low, STILL OPEN) — cash drift on purchase — v1 F20
`buyLivestock` sets `cashCents` by subtraction (`registry-livestock-sales.ts:780`) instead of `accountBalanceCents(ledger, 'cash')`. **Fix:** derive from ledger.

### SP-15 (Low, STILL OPEN) — `manage_processor_queue` not a tool — v1 F21
Only a `manage_livestock` action (`registry-livestock.ts:111`); `send_to_processing` ignores `processorDeliverySlots` while `registry-livestock-depth.ts:349-503` enforces them. **Fix:** shared `deliverToProcessor()` plus a read-only tool.

### SP-16 (Low, NEW) — prompt names nonexistent tools
`get_market_status` (and `get_farm_status`) return `UNKNOWN_TOOL` in the dispatcher; no such registrations exist in `src/farmbench/tools/`. **Fix:** register an alias or correct the prompt; document that NAV is read via `snapshot(run)`.

## FIXED since v1 (re-verified)

- **SP-F1 / v1 F1 — duplicate-notice crash.** `NOTICE-INPUT-ETA` base is wrapped in `uniqueNoticeId` (`src/farmbench/tools/registry/inputs.ts:268-271`; helper `src/farmbench/core/ids.ts#uniqueNoticeId`). **Probe:** three same-day `order_input` calls + day advance succeeded.
- **SP-F2 / v1 F2 — pork sale path.** `process_livestock` mints catalog-priced `pork` lots (`animal-care.ts:738-907`; `CULL_PRODUCT_BY_SPECIES.swine='pork'`, `animal-enterprises.ts:29-37`); `speciesForLivestockProduct('pork')='swine'` (`registry-livestock-sales.ts:51-73`); `sell_product` settles cash. **Probe:** `qty=100` → `revenueCents 7500`, `netRevenueCents 7481`.
- **SP-F3 / v1 F4 — provider schemas.** `COMMON_TOOL_ARG_KEYS` includes `species`, `speciesId`, `head`, `headCount`, `quantity`, `quantityKg`, `unit`, `product`, `inventoryLotId` (`input-schema-fallbacks.ts:24-142`), merged by `fallbackArgKeysFor` (`:145-151`).
- **SP-F4 / v1 F7+F8 — processing safety.** `send_to_processing` enforces quarantine, `checkLivestockSaleAllowed` and `saleGateForHerd` (`markets.ts:1298-1337`); `process_livestock` does the same (`animal-care.ts:803-833`). **Probe:** treated herd → `WITHDRAWAL_BLOCKED` on both; clean herd after 12 days → OK.
- **SP-F5 / v1 genetics cap.** `GENETICS_LEDGER_CAP = 400` (`livestock-cohorts.ts:75`); buying 40 head and advancing ticks succeeded.
- **SP-F6 / v1 F6 pricing exploit.** Swine payout = `weightLb × 0.74 × priceFor('pork') × headCount`, welfare premium applied, no cull-cow price (`markets.ts:1359-1375`, `:1398-1403`); receivable booked 14 days out (`:1421-1456`).

## Suggested fix order

1. SP-1, SP-4/SP-3 (restore a working, honest feed + curing loop).
2. SP-5, SP-7 (calibrate FCR/price/weight and wire the live tick).
3. SP-2, SP-6, SP-8, SP-9 (truthful names, manure, observation, husbandry).
4. SP-10–SP-17 (hygiene; add regression tests and update `lat.md` source links).
