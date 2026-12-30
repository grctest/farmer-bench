# Stage 1 — Catalog identity

Status: **Pass (source-verified)**. The `eco-water-quality` row loads from the
committed catalog and is the authority for practice, crops, measurement,
verification, term, fee, price and unit. A caller label cannot replace it.

## Evidence matrix

| Check | Source symbol / path | Evidence class |
|---|---|---|
| Row exists with the documented shape | `src/farmbench/catalog/data/ecosystem-markets/programs.json` (`id: eco-water-quality`) | source-verified |
| `kind=water_quality`, `practice=nutrient_management`, crops `corn,soybean,winter_wheat,oats` | same row | source-verified |
| `contract_years=3`, `permanence_years=3`, `measurement=soil_test`, `verification=registry` | same row | source-verified |
| `registry_fee_cents_per_acre=250`, `credit_price_cents=900`, `credit_unit=lb-N-reduced` | same row | source-verified |
| Catalog validates and loads into the run bundle | `loadEcosystemMarketCatalog` / `parseEcosystemMarketCatalog` (`catalog/ecosystem-markets.ts`), `loadCatalogBundle` → `bundle.ecosystemMarkets` (`catalog/loader.ts`) | source-verified |
| Eligible crop ids resolve to real crops | `assertEcosystemMarketReferences` (`catalog/loader.ts`) | source-verified |
| Program row is the enrollment authority | `enroll_ecosystem_market` (`tools/registry/advanced-systems.ts`), `enroll_ecosystem_market_season` (`tools/registry/programs.ts`) look the row up by `programId` from `context.catalog.ecosystemMarkets.programs` | source-verified |
| Caller artifacts (price/unit/term) cannot substitute | handlers take only ids/acres/practice; `credit_price_cents`, `credit_unit`, `contract_years` come from the catalog row; a price argument is rejected by `REJECTED_PRICE_ARG_KEYS` in `input-schema-fallbacks.ts` | source-verified |
| Catalog program terms are published in observation | `ecosystemProgramCatalogue` (`engine/observe-views.ts`) and `Observation.ecosystemPrograms` (`engine/observe.ts`) | source-verified |
| Scoring prices verified credits from the same shipped row | `SHIPPED_ECOSYSTEM_PROGRAMS` / `defaultPricers.ecosystemPrograms` (`engine/scoring.ts`, static import of the same JSON) | source-verified |

## Complete trace

1. **Registration.** `get_ecosystem_markets` (order 117), `enroll_ecosystem_market`
   (123), `verify_ecosystem_credits` (124), `settle_ecosystem_credits` (125) in
   `advancedSystemsToolEntries`; `enroll_ecosystem_market_season` and
   `cancel_ecosystem_enrollment` (24.4/24.5) in `programsToolEntries`.
   Each name appears once in `TOOL_REGISTRY` (duplicate names throw at
   `tools/registry.ts:950`).
2. **Exposure.** None of the six tools sets `placeholder`, `agentSafe: false`,
   an `available` predicate or a `prerequisite`; their phases are `*` (or
   `M/A/E` for the season/cancel tools). `providerVisibleTools` and
   `exportToolSchemas` therefore publish all six.
3. **Availability.** `availableToolsForState` filters only by phase, admission,
   optional `available(state)` and `prerequisite` domain; ecosystem tools carry
   none, so they are reachable in every opening state without an enabling
   domain.
4. **Schema.** `enroll_ecosystem_market` uses `schemaWithExtraArgs` and inherits
   `cropId`, `crop_id`, `fieldId`, `field_id`, `programId`, `practice`, `acres`
   and `measurementUncertaintyPct` from `fallbackArgKeysFor` → `COMMON_TOOL_ARG_KEYS`
   (`input-schema-fallbacks.ts`). `verify_ecosystem_credits` declares a closed
   inline schema (`recordId`, `fieldId`, `field_id`, `loggedActions`,
   `practice`). `settle_ecosystem_credits` is built from the same helper with
   `recordId`/`record_id`. `get_ecosystem_markets` is read-only with no args.
5. **Catalog authority.** `enroll_ecosystem_market` resolves
   `programId` against the bundle; `enroll_ecosystem_market_season` resolves the
   catalog row then wraps it in `ecosystemShortTermProgram`. The record stores
   `programId`, `creditUnit: program.credit_unit`, `registryFeeCents` from
   `ecosystemRegistryFeeCents(program, acres)` and `permanenceYears` from the
   catalog row. `verify_ecosystem_credits` and `settle_ecosystem_credits`
   re-resolve the row from `record.programId` — no caller value is trusted.
6. **Persistence / invariants.** `assertEcosystemRecord`
   (`engine/state/invariants-advanced-systems.ts`) checks the id, status,
   dates, fee, uncertainty, `contractYears`, `termYears`, settlement marker and
   `settlementQuoteCents`.
7. **Observation.** `ecosystemProgramCatalogue` publishes `creditUnit`,
   `creditPriceCents`, `contractYears`, `eligibleCropIds` and
   `enablingTool: enroll_ecosystem_market`; the sales slice publishes each
   record's `terms` from the same catalog row.

## Result

Every documented property of the `eco-water-quality` row is present in the
catalog and flows from the row into enrollment, verification, settlement and
observation. No finding in this stage.
