# Stage 1 - Catalog identity

The `diesel` row must load with its published price and tier bands from catalog authority, and a caller price must be rejected.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| One catalog row | Pass | source-verified | `src/farmbench/catalog/data/products/fuel.json`: `diesel`, category `fuel`, 120c/L, `price_index: diesel`, `supplier_id: fuel_terminal` |
| Row validates through the product schema | Pass | source-verified | `src/farmbench/catalog/products.ts#ProductCatalogSchema` (accepts optional `quote_adjustments`), `#parseProductCatalog` |
| Published quote is the price authority | Pass | source-verified | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1492-1523` reads `catalogProduct.base_price` and falls back to `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L` (120) |
| Tier bands are published and volume-based | Pass | source-verified | `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` (1,000 L -> 5%, 500 L -> 2%), `#fuelBulkDiscountRate:26-34` |
| Caller price rejected | Pass | source-verified | `refuel` reads `litres`, `source`, `grade`, `machineId` only (`src/farmbench/tools/registry/machinery-logistics.ts:837-873`); market price keys are filtered by `src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS` |
| Catalog adjustments reach pricing | **Fail** | source-verified | `quote_adjustments` is schema-only (`products.ts:87`); no engine/tool reads it. The live fees are hard-coded: `fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L` (15) and `machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` (20) |

## Full trace

- **Public tool:** `refuel` (`src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry:828-1208`, order 73); `order_input` for bulk diesel.
- **Handler:** `refuel` invoke (`machinery-logistics.ts:837-1206`); `order_input` (`src/farmbench/tools/registry/inputs.ts:165-455+`).
- **Mutation:** yard/machine tanks, diesel lots, scheduled fuel delivery (`machinery-logistics.ts:1092-1169`); input delivery (`src/farmbench/engine/input-market.ts:1048-1132`).
- **Night caller:** `src/farmbench/engine/machinery-system.ts#deliverDueFuel:1146-1220`; burn on work-order completion.
- **Observation:** `get_machinery_status`, `get_inventory`, `get_fuel_status` readouts; `lowFuelReserveObservation` (`src/farmbench/engine/machinery.ts:1538-1554`).
- **Ledger effect:** fuel purchases `prepaid_expenses`/`cash`, then `inventory`/`prepaid_expenses`; burn `fuel`/`inventory` (`machinery.ts:1400-1436`).
- **Source symbols:** `dieselQuoteCentsPerL`, `FUEL_BULK_DISCOUNT_TIERS`, `fuelBulkDiscountRate`, `DIESEL_PRICE_CENTS_PER_L`.
- **Evidence class:** source-verified.

## Analysis

The row and the volume tiers are real catalog/engine authority, and no caller can set a diesel price. The gap is that the catalog's own `quote_adjustments` rows are dead data: editing them changes nothing, while the engine constants silently duplicate their values. That is a provenance/parity weakness rather than a trust hole.

## Stage findings

- **D-05 (Low):** catalog `quote_adjustments` are never read; engine constants duplicate them without a parity check.
