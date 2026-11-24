# Findings and fixes — swine / pork farmer (v4)

Severity-ranked. Every v3 `still-open`, `NEW`, and `FIXED`-with-residual finding was re-opened against current source. A light seed-1 probe checked tool registration (`get_market_status: false`, `get_processor_queue: true`); full-season probes were not re-run. **All other findings are source-verified, runtime not re-probed**; no probe result is fabricated. v1/v2/v3 IDs are retained; **status is v4 status**.

Severity: **High** = blocks a correct/profitable pig year or corrupts a core mechanic; **Medium** = survivable material gap; **Low** = hygiene/naming drift. Status: **FIXED** verified closed; **still-open** re-confirmed; **PARTIAL** improvement with residual; **NEW**/**REGRESSED** none in v4.

---

## SP-18 — Medium — PARTIAL — Provisional cured sale price; booking-time mint closed

**Evidence.** FIXED part: a batch can no longer mint value at booking — `outputValueCents = consumedValueCents + totalCostCents` from the source lot plus posted labour/energy, with `NO_PROVENANCE` rejecting an unvalued source (`src/farmbench/engine/value-added-processing.ts:417-424`). Remaining: `PROCESSING_LINES.curing.salePriceCentsPerKg = 3000` (`:126`) is still a provisional *sale-realisation* register (~13–18× the raw price/kg before the provenance fix), so expected finished-good revenue is not calibrated. Source-verified, runtime not re-probed.

**Remaining fix.** Publish a calibrated cured-sale price band (e.g. `priceFor('pork') × yield + labour/energy + modest margin`) and check expected realised margin; the booking-time mint is already closed.

## SP-17 — Medium — PARTIAL — `components` declarative, one lot consumed

**Evidence.** `feedLivestock` debits only `inventoryLotId` (`src/farmbench/tools/livestock/registry-livestock.ts:433-438`); `components` stamps `herd.feedLot.components`. Components are validated as buyable feed SKUs (`:325-348`), closing the phantom loophole, but a declared complete ration still does not consume multiple lots. Source-verified, runtime not re-probed.

**Exact fix.** Consume each declared component pro rata, or require a single complete-feed SKU and reject multi-component declarations without matching inventory.

## SP-2 — Medium — PARTIAL — Species-key drift

**Evidence.** `canonicalSpeciesId` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`) resolves `pig`/`hog`/`swine_finish` → `swine` for buy/sell, but internal keys still diverge: `sow` (`src/farmbench/engine/livestock-breeding.ts:12,36`), `hog` (`src/farmbench/engine/market-rhythm.ts:26,32,152`), `swine_finish` (`src/farmbench/engine/calibrated-livestock.ts:26,44`). Source-verified, runtime not re-probed.

**Exact fix.** Move `canonicalSpeciesId` to a shared leaf module and call it at every species-keyed lookup (breeding, weight classes, calibration, rations, health).

## SP-8 — Medium — PARTIAL — Observation hides pig decision variables

**Evidence.** `avgWeightKg` is projected (`src/farmbench/engine/observe-views.ts:1318-1320`, typed at `observe.ts:189`) and a `livestock_processing` lever exists (`src/farmbench/engine/profit-opportunities.ts`), but `HerdObservation` has no `stage`, `readyForMarket` or processor slots, and the lever's tool is `manage_livestock` rather than `send_to_processing`. `cohortHealthReport` already computes these (`src/farmbench/engine/livestock-health.ts`). Source-verified, runtime not re-probed.

**Exact fix.** Project `stage`/`readyForMarket` from `cohortHealthReport` and `processorSlots` from the queue helper; correct the lever tool.

## SP-9 — Medium — PARTIAL — Husbandry gate for unmanaged herds

**Evidence.** FIXED part: `HOUSING_GUIDE_MATRIX` is now imported and consumed by `herdWelfare` (`src/farmbench/engine/livestock-welfare.ts:13,106`; housing matrix at `src/farmbench/engine/housing.ts:139`). Remaining: `herdDiscipline` still early-returns when `herdUnderManagement(herd)` is false (`src/farmbench/engine/livestock-husbandry.ts:49,179`), so unmanaged herds get no ration/switch/bunk/heat scoring. Source-verified, runtime not re-probed.

**Exact fix.** Default bunk/trough/creep values for all herds and drop or soften the `herdUnderManagement` early return.

## SP-19 — Low — still-open — Opening herds have no water reserve

**Evidence.** Opening pig herds start with `waterReserveL: 0` and shortage mortality applies nightly; the day-1 urgency is not prominent in orientation. Source-verified, runtime not re-probed.

**Exact fix.** Emit a day-1 `water` care-due alert in `buildObservation` or seed a small starting reserve in `src/farmbench/engine/scenario.ts#buildStartingState`.

## SP-13 — Low — PARTIAL — Auction book value not market-priced

**Evidence.** `auctionBookValueCentsPerHead = herd.valueCents / head` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:104,115,254`); repeat-seller includes `processing` (`:298-300`). Source-verified, runtime not re-probed.

**Exact fix.** Price bids off `priceFor('pork') × weightLb × dressing`.

## SP-16 — Low — still-open — `get_market_status` not a tool

**Evidence.** Light probe: `get_market_status` is absent from `listTools()` while `get_processor_queue` is present (`src/farmbench/tools/registry/markets.ts:1237`). The prompt names `get_market_status` (`prompts/13-swine-pork-farmer.md:24`). Probe-confirmed.

**Exact fix.** Register an alias tool or correct the prompt to name `manage_markets`/`get_processor_queue`.

---

## SP-5 — High — PARTIAL — Published flags verified; seed 1 unprofitable

**Current evidence.** `docs/reference/scripted-year-baseline.json` records seed 1 at −478,835¢ (`profitable:false`) and seeds 2–3 at +945,707¢ / +1,469,650¢ (`profitable:true`) — 2/3 profitable; `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 sets only the published-flag threshold, and `:40-49` fails closed when a published flag disagrees with recomputed profit. **Caveat:** seed 1 remains unprofitable, no pig-specific band exists, and the v3 -5,729,399¢ pig-only figure was not re-probed.

## SP-11 — Low — FIXED — ASF response finally consumed

**Current evidence.** `CALIBRATED_DISEASE_RESPONSE.asfSwine` (`src/farmbench/engine/calibrated-livestock.ts:384`) is now consumed by `SWINE_REPORTABLE_PATHOGENS = ['asf','prrs']` and the trace-back lock (`src/farmbench/engine/livestock-reportable.ts:38,60-61`), closing the "imported but unused" finding; PRRS is added.

## Other preserved FIXED paths

SP-1 (fodder-roots SKU + unknown-component rejection, `src/farmbench/catalog/data/feeds/feed.json`, `registry-livestock.ts:335-348`); SP-3/SP-4 (pork collect + curing, `value-added-processing.ts:174,361`); SP-F1..F6 (same-day orders, `sell_product('pork')`, withdrawal/quarantine gates, processor payout/capacity, `get_processor_queue`); SP-6 (swine manure rate, `src/farmbench/engine/manure-storage.ts`); SP-7 (`advanceGestation`, `allocateSequentialShares`, `dailyMortality`, calibrated FCR); SP-10 (colostrum seeded, `src/farmbench/engine/livestock-tick.ts`); SP-12 (species-gated procedures, `routine-husbandry.ts:16-118`); SP-14 (`accountBalanceCents`, `registry-livestock-sales.ts:1012`); SP-15 (`get_processor_queue`, `markets.ts:1237`).

---

## v3 findings now closed by applied fixes

- **SP-5** — PARTIAL: published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no pig-specific band.
- **SP-9** (housing half) — `HOUSING_GUIDE_MATRIX` consumed by `herdWelfare`.
- **SP-18 (booking half)** — finished-good value now derives from source plus cost, with `NO_PROVENANCE` gating (`value-added-processing.ts:417-424`); the provisional sale-price register remains.
- **SP-11** — ASF response consumed; PRRS added to the reportable set.

## Recommended fix order

1. SP-18 (cured price) and SP-5 caveat — publish a pig/cured reference band.
2. SP-17/SP-9/SP-8 — truthful ration consumption, welfare scoring and decision observability.
3. SP-2/SP-19 — unify species keys and surface the day-1 water need.
4. SP-13/SP-16 — auction pricing and tool/prompt naming. Preserve all FIXED paths and regressions.
