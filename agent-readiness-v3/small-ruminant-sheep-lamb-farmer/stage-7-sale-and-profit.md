# Stage 7 — Sale and profit

## Intended behaviour

The agent sells wool, lamb and culls through `sell_product` and cull/processing
paths, uses auction/processor capacity, and expects a fixed-seed 365-day year to
pay back feed, shearing labour and disease control. Design intent:
- `lat.md/events-markets.md#Markets and prices` — `sellSpot`/`sellSpotLot` price
  sales against inventory lots.
- `lat.md/tool-catalog.md#Markets and logistics` — `sell_product` is livestock-only
  and normalizes accepted product aliases before settlement.
- `lat.md/tool-plumbing.md#Livestock sales and processing` — `sellLivestockProduct`
  sells products and `speciesForLivestockProduct` resolves species.
- `lat.md/livestock-systems.md#Movement, processing, and reportables` — auction
  spread, processor daily capacity, withdrawal/quarantine sale gates.
- `lat.md/validity-evidence.md#Baselines` — the reference result is reproducibility
  evidence, not a profitability guarantee; no profitability floor is enforced.

## What works now (verified)

- **F5 FIXED:** `process_livestock` mints a real catalog-priced `lamb` inventory
  lot. Source: `src/farmbench/tools/registry/animal-care.ts:761-929` resolves
  `CULL_PRODUCT_BY_SPECIES.sheep = 'lamb'`
  (`src/farmbench/engine/animal-enterprises.ts:48`), checks sale gate, quarantine
  and withdrawal (`:826-855`) and posts inventory/livestock ledger entries with
  `priceSource:'catalog'`. `collect` is restricted to
  `DAILY_COLLECT_PRODUCTS.sheep = ['wool']`
  (`src/farmbench/tools/livestock/registry-livestock.ts:183-187`), so wool can no
  longer be relabelled as lamb; a `collect product:'lamb'` attempt is rejected
  with an `enablingTool:'process_livestock'` hint (`:595`).
- **F15 FIXED:** `send_to_processing` enforces
  `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` and `processorDeliverySlots`
  (`src/farmbench/tools/registry/markets.ts:1438-1469`); an over-capacity day
  returns `NO_DELIVERY_SLOT`.
- Wool sale settles real cash with a welfare multiplier. Seed-1 probe:
  `sell_product {product:'wool', lotId:'WOOL-0-H-002', quantity:46}` → `OK`,
  `revenueCents 5307`, `priceCentsPerUnit 113`, `welfareMultiplier 1.021`, book
  value 5198¢ (a small real margin).
- Caller price marks are ignored on both cull paths
  (`src/farmbench/tools/registry/animal-care.ts:674-696`), and both are
  catalog/engine priced.
- A full 365-day seed-1 advance completes without a crash: the clock rolls into
  year 1 and the probe recorded zero non-trivial tool rejections. A no-input run
  ended with cash 4,093,345¢ from 9,500,000¢ — consistent with the uncalibrated
  fixed-cost drag documented in `lat.md/validity-evidence.md#Baselines`, not with
  a sheep-branch crash.

## What is broken or missing now

- **N1 residual (S3):** the dedicated `cull_livestock` tool
  (`src/farmbench/tools/registry/animal-care.ts:583`) does **not** call
  `arrivalStandstill`, whereas `manage_livestock action:'sell'`
  (`src/farmbench/tools/livestock/registry-livestock.ts:1250-1264`) and the depth
  tool (`src/farmbench/tools/livestock/registry-livestock-depth.ts:215-229`) do.
  Both paths are price-safe after F3, but the two cull paths disagree on the
  six-day standstill rule.
- **N3 (S2) dominates the season:** because a bought flock starts with zero feed
  and water reserves and shortfall mortality is applied four times a day, the
  flock is usually extinct before shearing or lamb sales unless the agent
  front-loads feed delivery; see stages 2-3 and `findings-and-fixes.md`.
- **Profitability is not achieved by design:** no fixed-cost/yield calibration
  exists; the shipped reference loses about $50k on every seed and
  `scripts/check-reference-year.ts` enforces no profitability floor
  (`lat.md/validity-evidence.md#Baselines`). A fixed-seed sheep year cannot be
  shown to pay back feed, shearing labour and disease control with the current
  data. This is an external-data/product decision, not a sheep-only bug.
- There is no `lamb` opportunity lever in the profit-opportunities catalog
  (only `wool`, `src/farmbench/engine/profit-opportunities.ts:144-148`), so an
  agent is not nudged toward the now-real lamb sale path.

## Exact fixes

1. Route `cull_livestock` through the same `arrivalStandstill` gate as
   `manage_livestock action:'sell'` (pass `herd.movements` and the current
   absolute day; return the same `daysRemaining`/`reason` data).
2. Add a `lamb` opportunity entry pointing at `process_livestock` with
   `requires: 'a market-ready sheep flock'`.
3. For profitability, supply externally-sourced fixed-cost/yield calibration and
   only then add a profitability floor to `scripts/check-reference-year.ts`; do
   not invent arbitrary constants for this persona.
