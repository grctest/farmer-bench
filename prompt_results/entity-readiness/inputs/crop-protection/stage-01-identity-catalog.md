# Stage 1 — Identity and catalog (`crop protection SKUs`)

Five crop-protection SKUs are validated catalog products; the spray tool resolves labels from that catalog and rejects a caller-supplied price path.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| SKU catalog | `crop_protection.json`: 5 SKUs, base prices 1850–4800¢/L | source-verified | present |
| Catalog validation | `ProductCatalogSchema`/`loadProductCatalog` (catalog/products.ts:177,211) | source-verified | present |
| Label authority | `CROP_PROTECTION_LABELS[productId]` (field-work.ts:232) | source-verified | present |
| Catalog identity set | `CROP_IDS` (catalog/schemas.ts:43) | source-verified | present |
| Handler name in prompt | prompt cites `applySpray`; live symbol is `applySprayWorkOrder` (crop-operations.ts:970) | source-verified | gap (F-01) |

## Complete trace

- **Public tool/action:** `spray_field` (registry/field-work.ts:213); requires `product_id` (crop protection, per L) and `rate_l_ac`.
- **Registration/availability:** `TOOL_REGISTRY` (tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), dispatcher `invokeTool` (runner/dispatcher.ts:901).
- **Handler:** `CROP_PROTECTION_LABELS` lookup; `labelRateExceeded` hard-blocks over-rate (:233-248).
- **Engine mutation:** `createSprayWorkOrder` books; `applySprayWorkOrder` settles at completion.
- **Scheduler/Night caller:** work-order activation/settlement in scheduler/Night paths.
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** scouting and resistance reads disclose state.
- **Ledger/NAV:** `postLedgerEntry` (ledger.ts:141), `computeNav` (scoring.ts:757).

## Related findings

F-01 (stale prompt symbol).

## Resolved / now-fixed

None; five SKUs and label authority confirmed live.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `LABEL_RATE_EXCEEDED`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
