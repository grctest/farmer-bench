# Stage 1 — Identity and catalog — `compost`

The prompt premise "engine profile, not a catalog product" is **stale**: current source carries both an engine profile and a validated catalog product. 

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| `AMENDMENT_PROFILES.compost` = 4,200¢/ac, 1.04, +0.08, 18 kg/ha, 365 d | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:26-34 |
| `isAmendmentId` admits `compost` | source-verified | PASS | soil-amendments.ts:74-76 |
| Catalog product `compost` 4,200¢/acre with provenance | source-verified | PASS | catalog/data/products/soil_amendment.json (compost entry) |
| `ProductCatalogSchema` validates integer cents, unit, provenance | source-verified | PASS | catalog/products.ts:73-103,177-193 |
| `loadProductCatalog` loads category files | source-verified | PASS | catalog/loader.ts:33,216; catalog/products.ts:211 |
| Price duplicated in two authorities (engine const + catalog JSON) | source-verified | FINDING | soil-amendments.ts:29 vs soil_amendment.json |

## Trace

- **Tool/action + schema.** `get_amendment_status` (read-only) and `apply_soil_amendment`; neither accepts a price/quantity/rate argument.
- **Registration/availability.** `soilAmendmentToolEntries` (tools/registry/soil-amendments.ts:17-77) merged once into `TOOL_REGISTRY` (tools/registry.ts:149,578-632); duplicate names throw (634-644); `providerVisibleTools` hides only placeholders (736-738).
- **Handler.** `apply_soil_amendment` → `isAmendmentId` → `applySoilAmendment(state, fieldId, 'compost', clock)` (registry/soil-amendments.ts:27-43).
- **Engine mutation.** Profile constant is the only price authority at application (soil-amendments.ts:183-185); catalog product is not referenced by the handler.
- **Scheduler/Night.** Not applicable at identity stage; factors consumed at Night (see stage 3).
- **Persisted state/invariants.** `field.amendments` record (soil-amendments.ts:196-205); catalog product is immutable module data.
- **Observation/alert.** `get_amendment_status` reports factors, not catalog price (registry/soil-amendments.ts:56-74).
- **Ledger/NAV.** One fertilizer debit at application; no catalog-price settlement.
- **Exact symbols.** `AMENDMENT_PROFILES`, `isAmendmentId`, `ProductCatalogSchema`, `loadProductCatalog`, `applySoilAmendment`.
- **Evidence class.** source-verified; runtime not probed.

## Gates

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL (catalog price not disclosed at amendment status). Settled PASS. Repeatable PASS.

## Verdict

**Partially functional** — identity resolves, but the two price authorities can drift and the catalog SKU has no consumer (finding F-01).
