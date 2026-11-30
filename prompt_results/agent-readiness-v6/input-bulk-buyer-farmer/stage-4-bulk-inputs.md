# Stage 4: Bulk inputs — input-bulk-buyer-farmer

## Stage verdict

Partially functional (Medium IB-03)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Single `order_input` with quantity aliases | source-verified |
| Reachable | Supplier tiers, stock caps, cash | source-verified |
| Executed | `placeInputOrder` posts prepaid + schedules delivery | source-verified |
| Effective | Partial fills; chemical/terminal tiers empty (IB-03) | source-verified |
| Observable | Quote + tiers + ETA published | source-verified |
| Settled | Prepaid/inventory ledger posting | source-verified |
| Repeatable | One-time delivery; unique ids | source-verified |

## Trace (source-verified)

Fertilizer/chemical orders honour quantity aliases, engine-derived partial fills, stock caps and delivery scheduling. `coop_standard` publishes bulk tiers, but `chemical_dealer` and `fuel_terminal` publish empty `bulk_discounts` (IB-03), so bulk chemical/terminal fuel buys earn no discount.

## Positive path

A tiered co-op order earns the published discount.

## Negative / guard path

A chemical-dealer order earns no discount (IB-03).

## Exact source symbols

- `engine/input-market.ts#bulkDiscountCents#placeInputOrder#deliverDueInputOrders`
- `catalog/data/products/manifest.json#supplier_policies`

## Stage finding

**IB-03 (Medium):** empty supplier tiers.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) IB-03 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY`, `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_MAX_CENTS_PER_NIGHT`.
Changed files: `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/systems.ts`, `src/farmbench/engine/finance/obligations-night.ts`. Historical stage analysis above is retained; no runtime probe was run.
