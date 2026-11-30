# Stage 1 — Identity and catalog (`mycorrhizal_inoculant / seed_treatment`)

Both biologicals are engine amendment profiles and validated catalog products; their 2,600¢/acre and 1,500¢/acre prices are duplicated across engine and catalog.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Engine profiles | `AMENDMENT_PROFILES.mycorrhizal_inoculant` (soil-amendments.ts:44-52): 2600¢/acre, 1.12, 120 d; `.seed_treatment` (:53-61): 1500¢/acre, 1.05, 60 d | source-verified | present |
| Catalog SKUs | `soil_amendment.json` rows at 2600/acre and 1500/acre | source-verified | present |
| Catalog validation | `ProductCatalogSchema` (catalog/products.ts:177), `loadProductCatalog` (:211) | source-verified | present |
| Bounds | `MAX_AMENDMENTS_PER_FIELD = 6`, `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2` (:68-71) | source-verified | present |
| Price used at apply | engine constant only (:183-185) | source-verified | gap (F-01) |

## Complete trace

- **Public tool/action:** `apply_soil_amendment` (registry/soil-amendments.ts:21), `get_amendment_status` (:42).
- **Registration/availability:** `TOOL_REGISTRY` (tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), dispatcher `invokeTool` (runner/dispatcher.ts:901).
- **Handler:** `isAmendmentId` gate; price read from profile constant.
- **Engine mutation:** record with `durationDays` of 120 or 60 and `untilYearIndex`; one ledger posting.
- **Scheduler/Night caller:** `isActiveAmendment` (:121) bounds life; agronomy factors at :1253/:1488.
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** status tool; `amendmentAlerts` (:251).
- **Ledger/NAV:** `postLedgerEntry` (ledger.ts:141), `computeNav` (scoring.ts:757).

## Related findings

F-01 (duplicated price authority), F-04 (alert enabling-tool name).

## Resolved / now-fixed

Naming and provenance for both profiles are confirmed live; no identity finding.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-01`, `F-04`. No runtime provider or full suite was run.
