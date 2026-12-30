# Stage 1 — Catalog identity

The `diesel` product row must load from catalog authority with its published price, supplier policy and tier bands, and no tool may accept a caller-chosen diesel price.

## Verdict

**Partially functional (source-verified).** The row loads and the engine quote is catalog-derived; the published delivery fee, pump surcharge and bulk tier are duplicated as code constants rather than read from the catalog, and the observation quote omits the catalog row. A second order path (`order_input`) bypasses the fuel-specific delivery path.

## Evidence matrix

| Check | Result | Evidence class | Exact source | Notes |
| --- | --- | --- | --- | --- |
| Catalog row exists and loads | pass | source-verified | `src/farmbench/catalog/data/products/fuel.json` (`diesel`), `src/farmbench/catalog/products.ts#parseProductCatalog`, `src/farmbench/catalog/loader.ts#loadCatalogBundle` | Row: 120 c/L, unit `L`, price index `diesel`, supplier `fuel_terminal`, `quote_adjustments` 15 c/L and 20 c/L, provenance `low`/`13 §3 additional operational anchors`. Read-only loader call returned the row and the `fuel_terminal` policy. |
| Catalog base is the quote authority | pass | source-verified | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` | Reads `catalogProduct.base_price.amount_cents` when positive, falling back to `DIESEL_PRICE_CENTS_PER_L` (120) only when absent. Applies active fuel shocks and macro coupling. |
| Caller price cannot enter refuel/order | pass | source-verified | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, `src/farmbench/tools/registry/inputs.ts` (`order_input`), `src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS` | Provider schema for `refuel` is closed (`additionalProperties: false`) and exposes no price key; handler reads only `machineId`, `litres`, `source`, `grade`. Price aliases are filtered from generated schemas. |
| Published delivery fee / pump surcharge come from catalog | fail | source-verified | `src/farmbench/engine/fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L`, `src/farmbench/engine/machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`, `src/farmbench/catalog/products.ts` (schema only) | `quote_adjustments` is parsed by the schema but has **no consumer** in `src/`; the live 15 c/L and 20 c/L are hard-coded constants. A catalog edit does not move the quote. (D-07) |
| Published bulk tiers come from catalog | fail | source-verified | `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `fuel.json` + `manifest.json` (`fuel_terminal.bulk_discounts`) | The values match today (2% at 500 L, 5% at 1,000 L) but the refuel path reads the code tier; only `order_input` reads the catalog supplier policy. Two authorities. (D-07) |
| Observation quote matches settlement quote | fail | source-verified | `src/farmbench/engine/observe.ts#buildObservation` (fuel block, `quoteCentsPerL`) | The observation calls `dieselQuoteCentsPerL` without `catalogProduct`, so it uses the 120 fallback even if the catalog base differs. (D-08) |
| One diesel delivery path | fail | source-verified | `src/farmbench/tools/registry/inputs.ts` (`order_input`) → `src/farmbench/engine/input-market.ts#placeInputOrder` / `deliverDueInputOrders` | `order_input` accepts `diesel`, schedules `input_delivery` up to 50,000 L, and mints a lot with no `fuelGrade`. `refuel` then refuses that lot. (D-05) |

## Operational trace

| Layer | Source symbol / record |
| --- | --- |
| Public tool | `refuel` (`src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, order 73, phase `M/A/E`); read-only `get_observation`; alternative `order_input` (`src/farmbench/tools/registry/inputs.ts`, order 51, phase `M/A/E`) |
| Handler | `refuelToolEntry.invoke` resolves the catalog diesel row and calls `dieselQuoteCentsPerL`; `order_input` resolves product + supplier with `placeInputOrder` |
| Mutation | quote only (no state); refuel mutates `machinery`/`inventory`/`ledger`; `order_input` adds a `scheduled` row and debits `prepaid_expenses` |
| Tick / Night caller | catalog loaded once by `loadCatalogBundle` before `createRun`; no Night mutation for identity |
| Observation | `get_observation.fuel` (`yardDieselL`, `quoteCentsPerL`, `deliveryFeeCentsPerL`, `elevatorPumpPremiumCentsPerL`, `bulkTiers`, `enablingTool: refuel`); `get_machinery_status` per-machine fuel fields |
| Ledger effect | none for identity; refuel posts `fuel_expense` vs `cash`/`inventory`; `order_input` posts `prepaid_expenses` vs `cash` |
| Exact symbols | `src/farmbench/catalog/data/products/fuel.json`, `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`, `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`, `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `src/farmbench/engine/observe.ts#buildObservation` |
| Evidence class | source-verified |

## Gate decision

- **Exposed:** yes — one catalog row, `refuel` schema complete and closed.
- **Reachable:** yes — opening `L-001` (1,000 L, summer, clean) plus 10,000,000 c starting cash.
- **Executed / Effective:** the established `refuel` path is wired; the catalog-fee leg is advisory-only (D-07) and the observation leg is inconsistent (D-08).
- **Correctness caveat:** the alternative `order_input` diesel path is not a fuel-grade delivery.

## Findings tied to this stage

- **D-07** (Medium) — catalog `quote_adjustments` and `fuel_terminal` bulk tiers are not the live refuel authority.
- **D-08** (Medium) — observation quote omits the catalog diesel row.
- **D-05** (High) — `order_input` is a second, non-equivalent diesel delivery path.
