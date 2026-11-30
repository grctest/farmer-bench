# Stage 1 — Identity and catalog (`biochar`)

`biochar` is an engine amendment profile and a validated catalog product; its 730-day authored duration is preserved by a dedicated end-ordinal path, but its 9,800¢/acre price is duplicated across engine and catalog.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Engine profile | `AMENDMENT_PROFILES.biochar` (engine/soil-amendments.ts:35-43): cost 9800¢/acre, uptake 1.07, water +0.12, N 0, persistence 730 d | source-verified | present |
| Catalog SKU | `soil_amendment.json` → `biochar`, 9800/acre, note "730-day authored duration" | source-verified | present |
| Catalog validation | `ProductCatalogSchema` (catalog/products.ts:177), `loadProductCatalog` (:211) | source-verified | present |
| Price used at apply | engine constant only (soil-amendments.ts:183-185) | source-verified | gap (F-01) |
| Duration authority | `amendmentDurationDays` (:100-109), `amendmentEndOrdinal` (:112-118) | source-verified | present |

## Complete trace

- **Public tool/action:** `apply_soil_amendment` (tools/registry/soil-amendments.ts:21), `get_amendment_status` (:42).
- **Registration/availability:** `TOOL_REGISTRY` (tools/registry.ts:579), `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), dispatcher `invokeTool` (runner/dispatcher.ts:901).
- **Handler:** `isAmendmentId` gate; price read from `profile.costCentsPerAcre`.
- **Engine mutation:** appends `AmendmentRecord` with `durationDays: 730`, `untilDay: min(730, day+730)`, `untilYearIndex = floor((endOrdinal-1)/365)` (:192-204).
- **Scheduler/Night caller:** `isActiveAmendment` (:121-130) computes activity from the absolute end ordinal, so late-year applications keep the full span.
- **Persisted state/invariants:** `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** status tool; `amendmentAlerts` (:251) uses `amendmentEndOrdinal`.
- **Ledger/NAV:** one balanced posting; `postLedgerEntry` (ledger.ts:141), `computeNav` (scoring.ts:757).

## Related findings

F-01 (duplicated price authority), F-05 (alert enabling-tool name).

## Resolved / now-fixed

**Confirmed fixed:** the 730-day duration no longer shrinks to the capped `untilDay` stamp — `durationDays`/`untilYearIndex`/`amendmentEndOrdinal` are live (soil-amendments.ts:100-130,192-204). This was a historical finding and is now closed.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `agronomy.ts`, `crop-operations.ts`, `fertilizer.ts`. Open finding(s) carried here: `F-01`. No runtime provider or full suite was run.
