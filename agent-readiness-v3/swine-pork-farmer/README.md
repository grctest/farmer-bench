# Agent readiness (v3) — the swine / pork farmer

Fresh, source-grounded audit of whether an AI agent running **only** a hog enterprise — pigs raised for pork, feed conversion, and optional curing/processing — can run a coherent 365-day season through FarmBench's public tool surface. This is a genuine re-derivation from CURRENT code and fresh seed-1 dispatcher probes, not a copy of the v1 (`agent-readiness/swine-pork-farmer/`) or v2 (`agent-readiness-v2/swine-pork-farmer/`) audits. Those folders are read for context only.

## Scope

- **In scope:** four-phase / 365-day clock; public registry/dispatcher; buying and housing swine; ration/FCR/growth to market weight; breeding, health, withdrawal, routine piglet care; welfare and housing; live-hog and processing/carcass sale paths; curing; NAV.
- **Out of scope:** dairy, sheep, poultry, bees, grain-for-sale, heavy machinery tech trees, farmer home life, succession. Grain growing is in scope only as feed supply.

## Method

1. Read every non-test `lat.md/*.md` doc plus root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `livestock-systems`, `nutrient-herd-detail`, `livestock`, `crop-operations`, `environmental-systems`, `events-markets`, `marketing-channels`, `tool-catalog`.
2. Read the v1 and v2 swine folders for reference only; every claim was re-checked against current source.
3. Adopted the persona with `createRun({ seed: '1' })` → `createSession` → `invokeTool` (no live model provider), advancing morning/afternoon/evening plus `end_day` each simulated day.
4. Traced all seven stages for exposed / reachable / functional (real state mutation and settlement), and ran seed-1 probes for discovery, acquisition, ration/growth, processing/curing, sale, and a full 365-day NAV run.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`. Probe outputs are reported as observations, not citations.

## Fresh bottom line

**Most v1/v2 blockers are now genuinely FIXED and were re-verified on current code and seed 1:**

- The phantom-feed defect is gone: `fodder-roots` is a buyable catalog SKU (`src/farmbench/catalog/data/products/feed.json:37`), `feedLivestock` rejects unknown ration literals (`src/farmbench/tools/livestock/registry-livestock.ts:335-348`), and a full four-component ration returns `rationComplete: true, outputMultiplier: 1` in the seed-1 probe.
- Curing is no longer a dead end: `processValueAddedBatch` maps `pork → meat` and converts lb→kg (`src/farmbench/engine/value-added-processing.ts:169-187, 353-362`); seed-1 probe built a curing line, processed a `process_livestock` pork lot into `processed_curing`, and settled `sell_product('processed_curing')` for 118,560¢.
- `buy_livestock` accepts `pig` / `hog` / `swine_finish` aliases (`canonicalSpeciesId`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:757-764`); four same-day feed orders no longer crash; withdrawal/quarantine gates and processor daily-slot capacity are enforced on both sale paths; manure uses the 1.5 kg/head/day swine baseline; calibrated FCR/start-weight/ration-switch/bunk/heat helpers are wired into the live tick; colostrum is seeded at birth; routine procedures are species-gated; purchase cash comes from the ledger; and `get_processor_queue` is a registered read-only tool.

**What still breaks NOW:**

- **No profitable pig-only year (SP-5, HIGH).** A fully managed seed-1 season (daily water + complete ration, pigs grown 7 kg → 132 kg, 22 head sold at day 243) ended at **20,856,601¢ vs 26,586,000¢ opening = −5,729,399¢**. Weaner purchase is 30,000¢/head (`animals.json:110`) versus ~18,000¢/head live-weight payout (`src/farmbench/tools/registry/markets.ts:1492`). No profitability floor exists; this needs external economic calibration.
- **Cured-good price is uncalibrated (SP-18, MEDIUM, NEW).** `PROCESSING_LINES.curing.salePriceCentsPerKg = 3000` (`value-added-processing.ts:121`) against catalog `pork` at 75¢/lb (~165¢/kg, `livestock.json:99-104`) is an ~18x raw-to-finished markup; the processing economics are not the "modest margin" claimed in the module header.
- **Truth/decision drift remains (SP-2, SP-8, SP-9, SP-13, SP-16, SP-17).** Species keys still diverge internally (`sow`/`hog`/`swine_finish`); `HerdObservation` now shows `avgWeightKg` but still no stage, `readyForMarket`, or processor slots; `HOUSING_GUIDE_MATRIX` is read only by `getHousingGuide`; auction bids remain book-value anchored; the prompt's `get_market_status` tool does not exist; and `components` still stamps the ration rather than drawing multiple lots.

Verdict: the narrow pig strategy is now **end-to-end operable** — buy, house, water, feed a complete ration, grow to market weight, cure, and settle real cash through both sale paths. It is still **not a profitable or fully calibrated playable path**; the remaining failures are economic calibration, an uncalibrated cured-good price, and observation/naming drift — not missing tools or crashing wiring.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| SP-5 | High | STILL OPEN | No profitable pig-only year; seed-1 managed season −5,729,399¢; purchase/feed vs payout uncalibrated, no profitability floor. |
| SP-18 | Medium | NEW | `curing.salePriceCentsPerKg = 3000` vs raw pork ~165¢/kg is an ~18x uncalibrated finished-good markup. |
| SP-17 | Medium | PARTIAL | `components` now validated as buyable SKUs but still only the single `inventoryLotId` is consumed; multi-lot ration is declarative. |
| SP-2 | Medium | PARTIAL | Species keys still diverge (`swine`/`sow`/`hog`/`swine_finish`); `canonicalSpeciesId` fixes buy/sell but not all lookups. |
| SP-8 | Medium | PARTIAL | `HerdObservation` gained `avgWeightKg` and a `livestock_processing` opportunity exists; still no stage/`readyForMarket`/processor slots. |
| SP-9 | Medium | PARTIAL | Ration/switch/bunk/heat mechanics now live for managed herds; `HOUSING_GUIDE_MATRIX` still disconnected from `herdWelfare`. |
| SP-19 | Low | NEW | Opening herds have zero water reserve; seed-1 pigs dropped 40→22 head in the first two days if watering is not the day-1 action. |
| SP-13 | Low | PARTIAL | Repeat-seller detection now includes `processing`; auction bids still anchored on `herd.valueCents / head`. |
| SP-11 | Low | PARTIAL | `asf` is now reportable, but the calibrated `asfSwine` disease response is imported and never used. |
| SP-16 | Low | STILL OPEN | Prompt names `get_market_status`; no such tool exists (`manage_markets` / `get_processor_queue` are the real reads). |
| SP-1 | High | FIXED | Phantom `fodder-roots`: now a buyable SKU and unknown components rejected; probe `outputMultiplier = 1`. |
| SP-3 / SP-4 | High | FIXED | Raw-meat kg collect + curing: `pork` lot converts to kg and `processed_curing` settles cash (seed-1 probe). |
| SP-F1 | High | FIXED | Same-day multi-input notice ids deduplicated; four same-day orders succeeded in probe. |
| SP-F2 / SP-F4 / SP-F6 | High | FIXED | `sell_product('pork')` settles; withdrawal + quarantine + sale gates; weight-graded processor payout with welfare premium. |
| SP-F7 | Medium | FIXED | Processor capacity unified: `send_to_processing` enforces `processorDeliverySlots`; `get_processor_queue` tool registered. |
| SP-6 | Medium | FIXED | Pig manure uses `swine_finish` 1.5 kg/head/day, not the beef-cow rate. |
| SP-7 | Medium | FIXED | Calibrated FCR/start-weight/growth ceiling and ration-switch/bunk/heat helpers wired into the live tick. |
| SP-10 | Low | FIXED | Colostrum reserve now seeded at birth in the nightly tick and both manual birth handlers. |
| SP-12 | Low | FIXED | Routine procedures species-gated (`dehorn`/`hoof_trim`/`dental` exclude swine). |
| SP-14 | Low | FIXED | `buy_livestock` derives cash via `accountBalanceCents`, not subtraction. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — `get_herd_status`, weight/growth view, market/weight-class reads, care-due and processor notices, opportunity levers |
| [stage-2-acquisition.md](stage-2-acquisition.md) | Acquisition — `buy_livestock`, `order_input`, `mix_tmr`, housing/stocking caps, schema discoverability |
| [stage-3-feeding.md](stage-3-feeding.md) | Feeding — `SPECIES_RATIONS`, `evaluateRation`, FCR/growth, the former phantom-feed seam, reserve coverage |
| [stage-4-breeding-and-health.md](stage-4-breeding-and-health.md) | Breeding & health — sow windows, farrowing/colostrum, treatment + withdrawal, routine procedures, reportables |
| [stage-5-welfare-and-housing.md](stage-5-welfare-and-housing.md) | Welfare & housing — welfare premium, confinement bands, discipline, manure, dead stock |
| [stage-6-sale-and-processing.md](stage-6-sale-and-processing.md) | Sale & processing — `sell_product('pork')`, `send_to_processing`, processor slots, curing, auction |
| [stage-7-profit.md](stage-7-profit.md) | Profit — seed-1 365-day NAV result and its causes |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v1/v2 status, exact file/symbol fixes, NEW findings |

## Severity legend

- **High** — blocks a correct or profitable pig year, or corrupts a core production/economic mechanic.
- **Medium** — survivable but material gap: uncalibrated economics, dead/incorrect mechanics, or missing decision information.
- **Low** — hygiene, naming, or calibration drift with little practical impact on a pig season.
- **Status FIXED** — verified against current source and, where relevant, a seed-1 probe. **PARTIAL** — a fix landed but a residual remains. **STILL OPEN** — reproduced or confirmed present in current code. **NEW** — not raised in v1 or v2.
