# Stage 1 — Identity and catalog (biochar)

Result: **fully functional** (one Low finding, B-4). All claims **source-verified**.

## Complete trace

| Item | Source evidence | Class |
|------|-----------------|-------|
| Public tool/action | `apply_soil_amendment`, `get_amendment_status` (`src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries`) | source-verified |
| Schema | Generated fallback schema (`src/farmbench/tools/input-schema-fallbacks.json#apply_soil_amendment`), both `amendmentId`/`amendment_id` and `fieldId`/`field_id` aliases; catalog loader schema `src/farmbench/catalog/products.ts#ProductCatalogSchema` / `#InputProductSchema` (`additionalProperties:false`, integer price ≥1) | source-verified |
| Registration/availability | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (single spread at line 157), `#TOOL_BY_NAME` duplicate assertion (line 908–917), `#providerVisibleTools`, `#exportToolSchemas`; no `placeholder`/`agentSafe:false` on either entry | source-verified |
| Handler | `src/farmbench/tools/registry/soil-amendments.ts` lines 52–79; validates `isAmendmentId` then calls `applySoilAmendment(state, fieldId, amendmentId, state.clock)` | source-verified |
| Engine mutation | `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES.biochar` = cost 9800¢/acre, uptake 1.07, water +0.12, N 0, persistence 730; `#catalogAmendmentPriceCentsPerAcre` reads `soil_amendment.json` | source-verified |
| Scheduler/Night | n/a for identity; catalog loaded by `#loadProductCatalog` (`src/farmbench/catalog/products.ts#loadProductCatalog`, line 211) | source-verified |
| Persisted state/invariants | `src/farmbench/catalog/data/products/soil_amendment.json#biochar` row 32–40; `#parseProductCatalog` rejects duplicate ids/invalid links | source-verified |
| Observation/alert | `get_amendment_status` echoes `records` verbatim; observation `amendmentProfile` drawer publishes catalog/profile values (`src/farmbench/engine/observe-alerts.ts` ~3700) | source-verified |
| Ledger/NAV | n/a for identity | — |

## Verification of named checks

- `AMENDMENT_PROFILES#biochar` is an engine profile with a **730-day** duration
  (`persistenceDays: 730`, line 45). ✔
- Catalog row is state-backed: `base_price.amount_cents = 9800`, `unit = "acre"`,
  `provenance` present and `ProductCatalogSchema` closed. ✔
- Price at application is derived from the catalog, not the caller —
  `catalogAmendmentPriceCentsPerAcre` ignores caller price arguments entirely. ✔
- Units are acres and rate is `field.acres`, not a caller quantity. ✔
- **B-4**: the price is duplicated — profile `costCentsPerAcre: 9800` and catalog
  `amount_cents: 9800` are independent authorities (observation shows the profile
  value, application charges the catalog value). Currently equal; drift risk only.

## Evidence matrix (E/R/X/F/O/S/P)

| Gate | Status | Note |
|------|--------|------|
| E Exposed | pass | exactly one entry; correct `field_work` domain, phase `M/A/E` / `*` |
| R Reachable | pass | no prerequisite or availability predicate on the tool |
| X Executed | pass | dispatcher `normalizeToolArgKeys` → `validateToolArgs` → handler |
| F Effective | pass | catalog price and units drive the charge |
| O Observable | pass | status + observation drawer |
| S Settled | pass | no identity-stage posting |
| P Repeatable | pass | catalog is immutable after load |

## Finding

B-4 (Low) — see [findings-and-fixes.md](findings-and-fixes.md).
