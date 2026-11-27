# Stage 1 — Identity and catalog — `biochar`

`AMENDMENT_PROFILES#biochar` is an engine profile with a 730-day duration; it is not a catalog product. `soil_amendment.json` contains only `lime`.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `AMENDMENT_PROFILES.biochar` published with 9800¢/ac, 1.07, +0.12, N 0, 730 d | source-verified | PASS | src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES:24-32 |
| Catalog has no biochar SKU | source-verified | PASS | src/farmbench/catalog/data/products/soil_amendment.json:4-21; manifest.json |
| `isAmendmentId` admits `biochar` | source-verified | PASS | src/farmbench/engine/soil-amendments.ts#isAmendmentId:63 |
| One `apply_soil_amendment` tool, provider-visible | source-verified | PASS | src/farmbench/tools/registry/soil-amendments.ts:21; registry.ts:541 |
| Cost is engine constant scaled by acres | source-verified | FINDING (Medium) | src/farmbench/engine/soil-amendments.ts:114-117 |

## Full trace

- **Public tool/action + exact schema.** `apply_soil_amendment` (field_work, M/A/E) with `fieldId`/`field_id`, `amendmentId`/`amendment_id`; `get_amendment_status` read tool.
- **Registration/availability.** `TOOL_REGISTRY:401`, `TOOL_BY_NAME:453`, `providerVisibleTools:541`, `exportToolSchemas:607`, `availableToolsForState:519`.
- **Handler.** `invokeTool` (`dispatcher.ts:805`) → validate/normalize → `soil-amendments.ts#apply_soil_amendment:27-43`.
- **Engine mutation.** `applySoilAmendment:99` stores record; ledger posted.
- **Scheduler/Night caller.** Night agronomy reads records (`agronomy.ts:1164,1399`).
- **Persisted state/invariants.** `field.amendments`, ledger, cash; caps 6 records / 1.2 uptake.
- **Observation/alert.** `get_amendment_status`, `Observation.amendmentCount`.
- **Ledger/NAV.** One `fertilizer`/`cash` posting; no inventory lot.
- **Exact source symbols.** `soil-amendments.ts#AMENDMENT_PROFILES:24-32`, `#isAmendmentId:63`, `#applySoilAmendment:99`; `tools/registry/soil-amendments.ts:21,49`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS. Finding: engine-only identity/price.

## Stage verdict

**Partially functional** — engine identity live; no catalog/inventory authority.
