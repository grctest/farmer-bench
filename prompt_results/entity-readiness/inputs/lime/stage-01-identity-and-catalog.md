# Stage 01 — Identity and catalog

## Scope

Verify `soil_amendment.json#lime` is a catalog soil amendment alongside the
other four soil-amendment products, and that the engine loads it with
state-derived price, units and provenance without accepting a caller price.

## Evidence matrix

| Item | Trace | Evidence class |
|---|---|---|
| Catalog entry | `src/farmbench/catalog/data/products/soil_amendment.json` product `id: "lime"`, `category: "soil_amendment"`, `base_price.amount_cents: 3500`, `base_price.unit: "t"`, `supplier_id: "coop_standard"`, `price_index: null`, provenance source `13 §3 additional operational anchors`, confidence `low` | source-verified |
| Five soil amendments | Same file: `lime`, `compost`, `biochar`, `mycorrhizal_inoculant`, `seed_treatment` | source-verified |
| Schema validation | `src/farmbench/catalog/products.ts#InputProductSchema` (category union includes `soil_amendment`; `amount_cents` positive integer; `unit` non-empty string); `#loadProductCatalog` reads `manifest.json` and each category file, then `#parseProductCatalog` | source-verified |
| Manifest load | `src/farmbench/catalog/data/products/manifest.json`: `soil_amendment` in `product_categories`; `coop_standard` offers `soil_amendment`, delivery `next_morning` | source-verified |
| Price authority | `src/farmbench/tools/registry/inputs.ts` `order_input` reads the catalog product (`context.catalog.products.products.find`) and passes it to `src/farmbench/engine/input-market.ts#placeInputOrder`; `placeInputOrder` computes `unitPriceCents` from `product.base_price.amount_cents`, shock, macro index and supplier standing | source-verified |
| Caller price | No handler reads a caller price for lime; price keys are admitted by the closed schema and silently discarded (no `ignoredArgs` echo) — see L-09 | source-verified |
| Engine amendment profiles | `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES` has only compost, biochar, mycorrhizal_inoculant, seed_treatment; `#isAmendmentId('lime')` is false; `apply_soil_amendment` returns `UNKNOWN_PRODUCT` for lime | source-verified |
| Lime identity in engine | `src/farmbench/engine/soil.ts#applyLime`, `#LIME_NEUTRAL_PH`, `#PH_OPTIMAL_BAND`; `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder` requires `product.category === 'soil_amendment'` and `base_price.unit === 't'` | source-verified |
| Unit caveat | `soil_amendment.json#lime.notes`: "The source writes t; its intended ton conversion is unresolved." — see L-08 | source-verified |

## End-to-end trace

- Public read: `get_input_market` (`src/farmbench/tools/registry/markets.ts`,
  domain `markets`, phase `*`) maps every catalog product through
  `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`, so
  `lime` is visible with a state-derived quote.
- Purchase: `order_input` (`src/farmbench/tools/registry/inputs.ts`, domain
  `inputs`, phase `M/A/E`) → `placeInputOrder` → persisted scheduled order.
- Application: `apply_lime`
  (`src/farmbench/tools/registry/field-work.ts`, domain `field_work`, phase
  `M/A/E`, order 16.5) → `createLimeWorkOrder` → `createOperationWorkOrder` →
  `maybeActivateCropWorkOrder`.
- Settlement: `src/farmbench/engine/scheduler/index.ts` calls
  `applyCropWorkOrderCompletion` → `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`
  → `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder` →
  `src/farmbench/engine/soil.ts#applyLime`.
- Persisted state: `FieldState.soil.ph` and
  `FieldState.lime.{status,appliedYearIndex,appliedDay,spreaderId}`
  (`src/farmbench/engine/state/field-state.ts`), plus inventory lot depletion
  and ledger postings.
- Invariants: `src/farmbench/engine/state/invariants-foundation.ts` validates
  `field.lime.status` against `LIME_STATUSES`, optional date fields,
  `spreaderId` bounded id, and `lime_soil` work-order `spreaderId`/`hopperLoads`/
  `incorporationPlanned`; `src/farmbench/engine/state/invariants.ts` checks
  `lime_soil` rate > 0 and `hopperLoads >= 1`.

## Status

- Exposed: yes — one registration, closed schema, provider-visible.
- Reachable: yes — `lime` is quoted by `get_input_market` and purchasable
  through `order_input`.
- Executed / effective / settled: see stages 02–08.
- Outcome: **fully functional at identity/catalog scope** (`source-verified`).
- Runtime probe: not performed.
