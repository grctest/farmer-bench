# Stage 2 — Parts

## Intended behavior

An agent orders common parts ahead of need, pays a price and a lead time, and the resulting on-hand stock governs repair-job throughput. `lat.md/machinery-labor#Shop, parts and preventive maintenance` says `orderParts` buys common parts with a delivery day; `lat.md/machinery-labor#Inputs and upkeep` covers supplier pricing and stock caps; `lat.md/finance#Ledger` requires every money movement to be a balanced posting; `lat.md/tool-catalog#Machinery and labor` places the shop tool in the machinery domain.

## What works now

- `SHOP_PARTS` publishes five parts with provisional cost and lead-time bands: `oil_filter` 2,500c/2d, `drive_belt` 4,000c/3d, `hydraulic_hose` 3,200c/2d, `bearing` 5,500c/5d, `shear_pin` 800c/1d (`src/farmbench/engine/shop.ts:18-24`).
- `orderParts` validates the part id and integer quantity, enforces `MAX_PARTS_LINES = 12`, checks cash, computes cost with `costCents * floor(quantity)`, and stamps `arrivesDay`/`arrivesYearIndex` via `addInfoDays` (`src/farmbench/engine/shop.ts:119-174`). Reordering an existing part merges quantity and keeps the earlier ETA.
- Payment is a real balanced posting: `pay()` debits `repairs` and credits `cash`, then resets `finance.cashCents` from `accountBalanceCents` (`src/farmbench/engine/shop.ts:97-116`).
- Seed-1 probe: `oil_filter ×2` (5,000c) arrived on day 3, `drive_belt ×1` (4,000c) on day 4; `manage_shop status` showed both lines and cash fell; `onHandParts` returned 0 before the ETA and 2 afterwards.
- On-hand gating is real: opening a job before arrival returned `INSUFFICIENT_INVENTORY`; after arrival the same call succeeded and decremented the line by one (`src/farmbench/engine/shop.ts:241-243,255-257`).
- Lead-time math uses the fixed 365-day calendar (`addInfoDays`, `src/farmbench/engine/info-state.ts:167-176`), and the tool's generated schema exposes `partId`, `part_id`, and `quantity`, so native tool callers can order parts.
- `defer_upkeep`/`complete_upkeep` are separate, live money paths for scheduled upkeep (`src/farmbench/tools/registry/finance.ts:612-780,786-834`); probe: completing a `machinery` item posted 7,200c labour + 2,500c materials = 9,700c.

## What is broken or missing now

1. **No supplier shock, bulk discount, or price discovery in the shop (MSH-11 caveat).** `SHOP_PARTS` prices are fixed constants; unlike the input market (`lat.md/machinery-labor#Inputs and upkeep`), a shop order never consults `macroAdjustedUnitPriceCents` or `supplierOrderFill`. The persona's "uptime per dollar" has no price lever beyond quantity.
2. **No cancellation, resale, or partial refund.** `orderParts` debits cash immediately and there is no `cancel` action in `shopToolEntries` (`src/farmbench/tools/registry/shop.ts:32-101`); a mis-forecast order is a sunk cost even if the machine is sold or the part never used.
3. **No delivery event or notice.** Parts become on-hand purely by date comparison in `onHandParts`; there is no `NOTICE-PARTS-ARRIVED` and no `arrivesDay` reset, so the agent sees a stale ETA line (MSH-05).
4. **Fixed part→job mapping is one unit per job.** `openRepairJob` always consumes exactly one `partId` (`src/farmbench/engine/shop.ts:255-257`); there is no multi-part job and no way to express "this job needs two bearings".
5. **Upkeep debt is not visible in standard runs (MSH-06).** `get_upkeep` returns only `reserveCents` outside `realism_v1` (`src/farmbench/tools/registry/finance.ts:755-763`) even after `defer_upkeep` mutated the seam; probe confirmed the unchanged `reserveCents: 856500` before and after a defer/complete cycle.

## Exact fixes

- Add a shop-order price helper in `src/farmbench/engine/shop.ts` that adjusts `SHOP_PARTS[partId].costCents` through `macroAdjustedUnitPriceCents` and a bulk band keyed on quantity, then pass the resulting cost to `pay()`. Keep `SHOP_PARTS` as the base register so catalog/hash identity is unchanged.
- Add a `cancel` action to `shopToolEntries` (`src/farmbench/tools/registry/shop.ts`) that removes an inbound line not yet delivered and posts a reversed `repairs`/`cash` pair (or a published restocking fee) through `pay()`.
- Normalize delivered lines in `shopFor` (see stage 1 fix) and emit a bounded `PARTS_ARRIVED` notice from a nightly shop pass so the observation can announce availability.
- Generalize `openRepairJob` to accept `parts: readonly {partId, quantity}[]` (falling back to the existing single `partId` argument) and consume each on-hand line only after all are available.
- Extend `get_upkeep` in `src/farmbench/tools/registry/finance.ts:739-780` to return `items`, `debtByCategory`, and `deferredCount` in `standard` too, gated only by the seam's presence, so a standard-ruleset shop manager can see what it deferred.
