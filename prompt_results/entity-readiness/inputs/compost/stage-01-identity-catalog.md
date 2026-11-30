# Stage 1 — Identity and catalog (`compost`)

`compost` is both an engine amendment profile and a validated catalog product; the two carry independent copies of the same 4,200¢/acre price, so catalog and engine can drift apart.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Engine profile | `AMENDMENT_PROFILES.compost` (engine/soil-amendments.ts:26-34): cost 4200¢/acre, uptake 1.04, water +0.08, N 18 kg/ha, persistence 365 d | source-verified | present |
| Catalog SKU | `soil_amendment.json` → `compost`, `base_price 4200/acre`, `provenance estimate/low` | source-verified | present |
| Catalog validation | `ProductCatalogSchema` (catalog/products.ts:177), `loadProductCatalog` (:211), `InputProductSchema` (:73) | source-verified | present |
| Crop identity set | `CROP_IDS` (catalog/schemas.ts:43) | source-verified | present |
| Price authority used at apply | `applySoilAmendment` reads `profile.costCentsPerAcre` (soil-amendments.ts:183-185), not catalog | source-verified | gap (F-01) |

## Complete trace

- **Public tool/action:** `apply_soil_amendment` (action `apply_soil_amendment`, phase `M/A/E`, domain `field_work`), plus read tool `get_amendment_status` (tools/registry/soil-amendments.ts:21-58). Handler accepts `fieldId`/`field_id` and `amendmentId`/`amendment_id` aliases.
- **Registration/availability:** single ordered `TOOL_REGISTRY` (tools/registry.ts:579); `providerVisibleTools` (:741), `exportToolSchemas` (:807), `availableToolsForState` (:715), `findTool` (:675); dispatcher `invokeTool` (runner/dispatcher.ts:901) validates via `validateToolArgs` (runner/tool-validation.ts:43) and normalizes via `normalizeToolArgKeys` (tools/registry-types.ts:357).
- **Handler:** `isAmendmentId` (soil-amendments.ts:74) gates the id; catalog product rows are loaded but not consulted for price.
- **Engine mutation:** `applySoilAmendment` posts a cash/fertilizer ledger pair and appends an `AmendmentRecord` carrying `durationDays: 365` and `untilYearIndex`.
- **Scheduler/Night caller:** Night agronomy reads the record through `amendmentUptakeFactor`, `amendmentWaterFactor`, `amendmentNitrogenCreditPerTick` (agronomy.ts:894,1253,1488).
- **Persisted state/invariants:** `untilDay` capped at 730 while `durationDays` holds the authored 365-day span (soil-amendments.ts:192-203); `assertStateInvariants` (engine/state/invariants.ts:115) at commit.
- **Observation/alert:** `get_amendment_status` reports records and factors; `amendmentAlerts` (:251).
- **Ledger/NAV:** one balanced posting per application; `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:208), `computeNav` (scoring.ts:757).

## Related findings

F-01 (duplicated price authority).

## Resolved / now-fixed

Previously stale "expiry shrinks long-duration record" concern is **resolved**: `amendmentDurationDays`, `amendmentEndOrdinal`, `untilYearIndex` (soil-amendments.ts:100-130,192-203) are live and source-verified.

## Evidence class note

All claims **source-verified** against current `src/`; no runtime probe was authorized. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-01`. No runtime provider or full suite was run.
