# Stage 5 — Health and breeding: vaccination, treatment, withdrawal, shop and herd work

**Agent goal:** keep the flock healthy, treat disease with a real withdrawal clock, service equipment through the shop, and make sure no treated bird is sold early — including through the processor path.

**Intent:** `lat.md/livestock-systems.md#Disease and health`, `lat.md/livestock-systems.md#Preventive herd health`, `lat.md/livestock-systems.md#Herd-work days`, `lat.md/livestock-systems.md#Routine procedures`, `lat.md/compliance-trade.md#Food safety`, `lat.md/machinery-labor.md#Shop, parts and preventive maintenance`, `lat.md/tool-plumbing.md#Livestock action tables`.

## Intended behavior

`vaccinateHerd` prevents disease and `recordTreatment` books a withdrawal course that `checkLivestockSaleAllowed` / `withdrawalTicksRemaining` enforce (`lat.md/livestock-systems.md#Disease and health`; `src/farmbench/engine/livestock-health.ts:32,62,88`). Preventive health schedules, diagnostics, routine procedures, shop parts/repairs and herd-work sessions are all paid, skill-gated seams (`lat.md/livestock-systems.md#Preventive herd health`, `#Routine procedures`, `#Herd-work days`; `lat.md/machinery-labor.md#Shop, parts and preventive maintenance`). The same sale gate must apply to every exit path, including processing (`lat.md/compliance-trade.md#Food safety`; `lat.md/livestock-systems.md#Movement, processing, and reportables`).

## What works now (verified, seed 1)

- **CF-4 FIXED — withdrawal is enforced on processing.** Probe: `manage_livestock({ action:'treat', product:'antibiotic', doseMlPerHead:5 })` returned `withdrawalTicks: 48`; `send_to_processing({ species:'layer', headCount:5 })` then returned `WITHDRAWAL_BLOCKED` with `withdrawalTicksRemaining: 47` and the blocking treatment id. `process_livestock` likewise returned `WITHDRAWAL_BLOCKED`. The gates are now in `send_to_processing` at `src/farmbench/tools/registry/markets.ts:1309-1337` (`checkLivestockSaleAllowed` at `:1309`, `saleGateForHerd` at `:1326`), and in `process_livestock` at `src/farmbench/tools/registry/animal-care.ts:803-833`. Quarantine is also checked (`markets.ts:1298-1308`).
- Vaccination/treatment are reachable via `manage_livestock` action tables; `recordTreatment` returns a treatment id and dose-precision assessment (`src/farmbench/engine/livestock-health.ts:32`). The normal `manage_livestock sell` path enforces withdrawal and, after a fresh purchase, arrival standstill (`STANDSTILL_BLOCK`, `daysRemaining: 6`) — both confirmed in probes.
- `get_herd_status` publishes withdrawal ticks and disease/seam data (`src/farmbench/tools/registry/foundation.ts:67`; `src/farmbench/engine/observe.ts:186-197`), so an agent can see when a treated bird becomes sellable.
- Preventive/shop/herd-work tools (`schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status`, `manage_shop`, `manage_herd_work`, `process_livestock`) are registered, non-placeholder and provider-visible (371 tools in the current registry; probe listed all named tools). Parts, lead times, vaccine-fridge cold-chain and weigh/drench sessions are real state (`src/farmbench/engine/shop.ts`, `src/farmbench/engine/herd-work.ts`).
- Routine procedures post real cash/care ledger effects; the F1 fix made vet/pregnancy/birth fee postings derive cash from the freshly posted ledger (`agent-readiness/implementation-status.md:7-12`).

## What is broken or missing now

**n/a — both critical v1 health findings are fixed.** CF-4 (processing ignored withdrawal) and CF-3's mis-settlement (which made the bypass profitable) are closed with regression coverage (`agent-readiness/implementation-status.md:89-96`).

**CF-16 (Low, new, still open) — processor delivery slots are advisory.** `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1263-1469`) never calls `processorDeliverySlots` from `src/farmbench/engine/livestock-processing.ts`, so an agent can ship unlimited head in one call despite the documented finite `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` (`lat.md/livestock-systems.md#Movement, processing, and reportables`). This weakens, but no longer corrupts (CF-4 gate remains), the food-safety/logistics contract.

**Breeding is correctly a no-op for poultry.** `breedingSpeciesForHerd` returns `null` for layer/broiler (`src/farmbench/tools/livestock/registry-livestock-sales.ts:605-621`) and `BREEDING_WINDOWS` covers only cattle/sheep/swine. This is intended — reproduction is the hatchery seam — but the `breed` action description does not say so, so an agent may waste rounds. Low impact, no new ID.

**CF-17 (Low, new, still open) — shell quality is cosmetic at sale.** There is no egg-grade component in `sellLivestockProduct`: price is the catalog base × a generic lot-quality/honey multiplier clamped to `[0.25, 1.5]` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:199-202,470`). `shellQualityPct` from the layer program (`src/farmbench/engine/poultry.ts:267,409`) never reaches settlement, so lighting/molt has no economic payoff on the sale side. Documented in [stage 7](stage-7-harvest-and-sale.md).

**CF-13 (Medium, still open).** Health/growth calibration constants are not the live ones (see [stage 6](stage-6-production.md)).

## Exact fixes

1. Enforce processing capacity: have `send_to_processing` call `processorDeliverySlots(state, clock)` (`src/farmbench/engine/livestock-processing.ts`) and reject or queue when `headCount` exceeds remaining daily capacity; add a test for two large shipments on one day.
2. Feed `shellQualityPct` into an egg-grade multiplier in `livestockProductLotAmounts` / `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:103,199`), derived from the active layer batch, so the layer program has a payoff.
3. Note in the `breed` action description that poultry reproduce through `manage_poultry set_eggs` / the hatchery, not `breed`.
4. Wire calibrated mortality/withdrawal baselines into the live poultry tick (CF-13 fix in stage 6).
