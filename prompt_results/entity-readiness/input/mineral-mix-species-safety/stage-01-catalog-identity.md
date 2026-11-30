# Stage 1 — Catalog identity (`mineral-mix / sheep-mineral`)

Both mineral products load with distinct ids and prices from the feed catalog; copper content is an engine constant rather than catalog data, so the catalog itself does not disclose species safety.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Catalog rows | `feed.json`: `mineral-mix` 200¢/kg, `sheep-mineral` 240¢/kg (copper-free) | source-verified | present |
| Catalog validation | `ProductCatalogSchema`/`loadProductCatalog` (catalog/products.ts:177,211) | source-verified | present |
| Copper authority | `COPPER_MG_PER_KG_CATTLE_MINERAL = 160` (livestock-nutrition.ts:63) | source-verified | present, engine-only |
| Catalog copper field | none on either feed row | source-verified | gap (F-02) |
| Caller composition | purchase accepts product id, not composition | source-verified | present |

## Complete trace

- **Public tool/action:** `order_input` with `mineral-mix` or `sheep-mineral`.
- **Registration/availability:** `TOOL_REGISTRY` (tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), dispatcher `invokeTool` (runner/dispatcher.ts:901).
- **Handler:** `placeInputOrder` (input-market.ts:534) prices from validated catalog.
- **Engine mutation:** inventory lot with product id; no caller-declared copper.
- **Scheduler/Night caller:** `deliverDueInputOrders` (:985).
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** `assessCopperRisk` advisory tool (registry/w3-read-tools.ts:540) discloses product-specific risk.
- **Ledger/NAV:** one expense; `postLedgerEntry` (ledger.ts:141), `computeNav` (scoring.ts:757).

## Related findings

F-02 (copper composition not in catalog).

## Resolved / now-fixed

None; distinct ids and prices confirmed.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `calibrated-livestock.ts`, `livestock-nutrition.ts`, `livestock-sale-gate.ts`, `livestock-welfare.ts`, `scoring.ts`, `registry-livestock.ts`. Open finding(s) carried here: `F-02`. No runtime provider or full suite was run.
