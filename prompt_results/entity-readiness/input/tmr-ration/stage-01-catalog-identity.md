# Stage 1 — Catalog identity (`tmr-ration`)

The `tmr-ration` row loads from the feed catalog with a published price and a dairy-only scope; no caller-declared price or composition is accepted on purchase.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Catalog row | `feed.json` → `tmr-ration`, 45¢/kg, note "made on-farm with mix_tmr; top-dresses dairy yield for 7 days" | source-verified | present |
| Catalog validation | `ProductCatalogSchema`/`loadProductCatalog` (catalog/products.ts:177,211) | source-verified | present |
| Ration membership | `RATION_PRODUCTS`/`SPECIES_RATIONS` (engine/livestock-ration.ts:20,57); dairy requires `tmr-ration` (:89-93) | source-verified | present |
| Caller price | purchase tool derives price from catalog/quote, no price argument | source-verified | present |

## Complete trace

- **Public tool/action:** `order_input` with `productId: 'tmr-ration'`; `mix_tmr` for a farm-mixed lot (registry/inputs.ts:585).
- **Registration/availability:** `TOOL_REGISTRY` (tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), dispatcher `invokeTool` (runner/dispatcher.ts:901).
- **Handler:** `placeInputOrder` (input-market.ts:534) prices from validated catalog; `mix_tmr` writes `tmrMix` composition/debit (:1089).
- **Engine mutation:** inventory lot; no caller composition on purchase.
- **Scheduler/Night caller:** `deliverDueInputOrders` (:985).
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** inventory/ration status reads.
- **Ledger/NAV:** one expense; `postLedgerEntry` (ledger.ts:141), `computeNav` (scoring.ts:757).

## Related findings

None on this stage.

## Resolved / now-fixed

Catalog authority confirmed live; no caller price admitted.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `calibrated-livestock.ts`, `dairy-operations.ts`, `livestock-growth.ts`, `livestock-nutrition.ts`, `livestock-ration.ts`, `livestock-tick.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
