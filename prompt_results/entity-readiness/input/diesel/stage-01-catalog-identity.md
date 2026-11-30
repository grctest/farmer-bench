# Stage 1 — Catalog identity (`diesel`)

The `diesel` row loads from the fuel catalog with the published 120¢/L base and quote adjustments; every public refuel/delivery path derives its price from that catalog, not from a caller argument.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Catalog row | `fuel.json` → `diesel`, 120¢/L, `price_index: diesel`, delivery fee 15¢/L, pump surcharge 20¢/L | source-verified | present |
| Catalog validation | `ProductCatalogSchema`/`loadProductCatalog` (catalog/products.ts:177,211) | source-verified | present |
| Price authority | `DIESEL_PRICE_CENTS_PER_L = 120` (fuel-pricing.ts:10); `dieselQuoteCentsPerL` (machinery.ts:1152) reads catalog base first (:1153-1159) | source-verified | present |
| Caller price | refuel/delivery handlers call `dieselQuoteCentsPerL` with catalog/shock/market state (machinery-logistics.ts:519-527) | source-verified | present |

## Complete trace

- **Public tool/action:** `refuel` (registry/machinery-logistics.ts:490+) and `order_input` fuel paths.
- **Registration/availability:** `TOOL_REGISTRY` (tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), dispatcher `invokeTool` (runner/dispatcher.ts:901).
- **Handler:** derives `dieselCentsPerL` from catalog + active shocks + market; no price argument accepted.
- **Engine mutation:** expenses and tank/inventory updates only after price is derived.
- **Scheduler/Night caller:** `deliverDueFuel` (machinery-system.ts:885) materializes delivered lots.
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** quote disclosed in `get_fuel_status` via `dieselQuoteCentsPerL` (observe.ts:229).
- **Ledger/NAV:** one posting per delivery/refuel; `computeNav` (scoring.ts:757).

## Related findings

None on this stage.

## Resolved / now-fixed

Catalog authority confirmed live; no caller price path found.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `fuel-pricing.ts`, `machinery-system.ts`, `machinery.ts`, `scoring.ts`, `supply-shocks.ts`, `machinery-logistics.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
