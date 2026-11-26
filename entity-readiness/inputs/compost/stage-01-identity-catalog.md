# Stage 1 — Identity and catalog — `compost`

`AMENDMENT_PROFILES#compost` is an engine profile, not a catalog product. `soil_amendment.json` contains only `lime`; no compost SKU exists in any product catalog.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `AMENDMENT_PROFILES.compost` published with 4200¢/ac, 1.04, +0.08, 18 kg/ha, 365 d | source-verified | PASS | src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES:14-23 |
| Catalog has no compost SKU (only lime in soil_amendment.json) | source-verified | PASS | src/farmbench/catalog/data/products/soil_amendment.json:4-21; manifest.json:1-15 |
| `isAmendmentId` admits `compost` | source-verified | PASS | src/farmbench/engine/soil-amendments.ts#isAmendmentId:63 |
| One `apply_soil_amendment` registration, provider-visible | source-verified | PASS | src/farmbench/tools/registry/soil-amendments.ts:21; src/farmbench/tools/registry.ts:541 |
| Cost is an engine constant scaled by acres, not catalog/state-index price | source-verified | FINDING (Medium) | src/farmbench/engine/soil-amendments.ts:114-117 |

## Full trace

- **Public tool/action + exact schema.** `apply_soil_amendment` (field_work, action `apply_soil_amendment`, M/A/E) accepts `fieldId`/`field_id`, `amendmentId`/`amendment_id`; closed fallback schema. `get_amendment_status` (phase `*`, readOnly) reports records/factors.
- **Registration/availability.** `TOOL_REGISTRY:401`, `TOOL_BY_NAME:453`, `providerVisibleTools:541`, `exportToolSchemas:607`, `availableToolsForState:519` (no hidden state gate).
- **Handler.** `invokeTool` (`dispatcher.ts:805`) → validate/normalize → `soil-amendments.ts#apply_soil_amendment:27-43`.
- **Engine mutation.** `applySoilAmendment:99` validates id, cash, cap; stores record on `field.amendments`.
- **Scheduler/Night caller.** Night agronomy reads records (`agronomy.ts:812,1164,1399`).
- **Persisted state/invariants.** `field.amendments` (`AmendmentRecord`), ledger, cash; bounded by `MAX_AMENDMENTS_PER_FIELD=6`, `MAX_AMENDMENT_UPTAKE_FACTOR=1.2`.
- **Observation/alert.** `get_amendment_status` and `Observation.amendmentCount` (`observe.ts:707`).
- **Ledger/NAV.** `postLedgerEntry` debits `fertilizer`/credits `cash` once; no inventory lot.
- **Exact source symbols.** `soil-amendments.ts#AMENDMENT_PROFILES:14`, `#isAmendmentId:63`, `#applySoilAmendment:99`; `tools/registry/soil-amendments.ts:21,49`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS. Finding: engine-only identity and price authority.

## Stage verdict

**Partially functional** — engine identity live; no catalog product/inventory authority.
