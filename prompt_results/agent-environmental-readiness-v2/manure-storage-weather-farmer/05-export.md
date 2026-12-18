# Stage 5 — Export

Question: does `haulManure` mint an already-settled lot that bulk sale retires without a second credit?

Re-audit after remediation. Static audit only: no test or season was run.

## What works

- **source-verified** `haulManure` validates whole kilograms against the facility level (`INSUFFICIENT_INVENTORY`), caps hauls per crop year at `MAX_MANURE_HAULS` (24), prices freight by load count and distance, requires affordable cost, records a `ManureHaulRecord`, and draws the herd pool and the facility together (`src/farmbench/engine/manure-storage.ts:747-859`).
- **source-verified** the **facility** level is the stored-mass authority: a haul is allowed after the producing herd is sold, as long as the facility holds the kilograms (`:767-771`).
- **source-verified** a sold haul credits revenue through the ledger and mints a lot with `saleSettled: true` and `valueCents: 0` (`:812-848`); `sell_bulk_lot` zeroes that lot and returns `revenueCents: 0`, and a repeat returns `ALREADY_SETTLED` (`src/farmbench/tools/registry/manure.ts:47-89`). No second cash credit exists.
- **source-verified** the tool resolves the sale price from the catalog `manure` product (2 cents/kg, unit `kg`) and labels `priceSource: catalog|provisional` (`src/farmbench/tools/registry/manure-storage.ts:266-273, 290`); no caller price argument exists in the schema (`:36-48`). This addresses the old "provisional price" finding at the tool layer.
- **source-verified** haul quantities are whole kilograms, so recorded mass, the lot and settlement agree.

## Gaps

- **source-verified** the engine default is still `MANURE_PROVISIONAL_CENTS_PER_KG = 1.2` (`src/farmbench/engine/manure-storage.ts:725, 754`), and the haul is still instantaneous: there is no delivery lag or destination, unlike `schedule_delivery` for grain.
- **source-verified** freight is computed from a caller-chosen `distanceKm` with a schema minimum of 0 (`src/farmbench/tools/registry/manure-storage.ts:43`; engine check `:772-774`), and `freightCostCents(0, loads)` is 0 (`src/farmbench/engine/elevator.ts:102-115`). An agent can therefore sell at full price with zero freight by passing 0 km.
- **source-verified** a haul with `sell: false` mints no lot at all (`src/farmbench/engine/manure-storage.ts:820-825`): the manure and the freight are simply spent. That disposal semantics is not stated in the tool description (`src/farmbench/tools/registry/manure-storage.ts:129`).
- **source-verified** `ManureHaulRecord.saleSettled` is written (`src/farmbench/engine/manure-storage.ts:798`) but never read; the lot's own flag is the authority.

## Fix

- Resolve the sale price only through the catalog row and remove the engine default (make `priceCentsPerKg` required or derive it inside the engine from a catalog accessor), so the provisional constant cannot leak into a call.
- Derive haul distance from a registered destination (or charge a published minimum) instead of trusting a caller number; add a one-day delivery lag to match the grain haul path.
- Document non-sale hauling as paid disposal, or mint a zero-value lot so the mass stays traceable.
- Remove the unused `saleSettled` field from `ManureHaulRecord` or read it in the bulk-sale handler.

## Evidence

**source-verified** = read in this checkout. No runtime probe was run.
