# Stage 1 — Identity and catalog

**Verdict: Partially functional** (identity and units are catalog-backed;
price authority is duplicated and the charging path bypasses the run catalog).

## Scope

`biochar` is Biochar, 9,800¢/acre. Verify `AMENDMENT_PROFILES#biochar` is an
engine profile with a 730-day duration, and that the catalog or engine profile
loads it with state-derived price, units and provenance. A caller-supplied price
or quantity is a finding.

## Evidence matrix

| Gate | Tool / symbol | Observation | Evidence class |
|---|---|---|---|
| Closed amendment vocabulary | `soil-amendments.ts#AMENDMENT_PROFILES`, `#isAmendmentId` (L28-L98) | `biochar` id, name `Biochar`, `costCentsPerAcre: 9800`, `uptakeFactor: 1.07`, `waterHoldingUplift: 0.12`, `nitrogenCreditKgHa: 0`, `persistenceDays: 730` | source-verified |
| Catalog row | `catalog/data/products/soil_amendment.json` | `id: biochar`, `base_price.amount_cents: 9800`, `unit: acre`, `supplier_id: coop_standard`, `price_index: null`, `provenance {source: estimate, confidence: low}`, `notes: "Engine profile price; 730-day authored duration."` | source-verified |
| Catalog schema validation | `catalog/products.ts#ProductCatalogSchema` (L177), `#loadProductCatalog` (L211) | `soil_amendment` is a `ProductCategorySchema` member; `InputProductSchema` requires integer `amount_cents >= 1`, non-empty `unit`, provenance | source-verified |
| Catalog loader | `catalog/loader.ts#loadCatalogBundle` (L277) | loads `loadProductCatalog()` into every run's `context.catalog` | source-verified |
| Provider-visible price/unit | `get_input_market` (`tools/registry/markets.ts` order 74) → `market-input-quote.ts#inputMarketQuote` | returns per-product state-derived `unitPriceCents`, unit, supplier, bulk tiers, ETA | source-verified |
| Price authority used for charging | `soil-amendments.ts#catalogAmendmentPriceCentsPerAcre` | `rows = options.catalog?.products ?? soilAmendmentCatalog.products`; tool passes **no** catalog, so charging always reads the shipped JSON | source-verified |
| Second price authority | `AMENDMENT_PROFILES#biochar.costCentsPerAcre` | echoed in `observe-alerts.ts#fieldDecisionProjection.amendmentProfile.profiles[].costCentsPerAcre`; never used for charging | source-verified |
| Caller-forged price rejection | `tool-validation.ts#REJECTED_PRICE_ARG_KEYS`, schema `additionalProperties: false` | `priceCents`/`price` are read-only/echoed, not authoritative; `apply_soil_amendment` handler ignores any price arg | source-verified |
| Caller-forged quantity | `apply_soil_amendment` has no quantity arg | charge is always `Math.max(1, Math.round(field.acres * catalogPrice))` | source-verified |

## Full trace

1. **Registration.** `soil-amendments.ts#soilAmendmentToolEntries` (order 24.95)
   registers `apply_soil_amendment`, domain `field_work`, phase `M/A/E`, no
   `placeholder`, no `available` predicate, no `prerequisite`; (order 24.96)
   `get_amendment_status`, phase `*`, `readOnly: true`.
2. **Exposure.** `providerVisibleTools()` and `exportToolSchemas()` admit both
   names; `availableToolsForState` filters only on phase and admission, so both
   are reachable from a standard opening.
3. **Schema.** No hand-written `inputSchema`, so the registry builds a generated
   schema from `handlerArgSurfaceFor`: `additionalProperties: false`; canonical
   properties include `field_id`, `amendment_id`, `inventoryLotId`, plus generic
   keys (`from_day`, `to_day`, `limit`, `year_index`, `zone_id`, `soilMoistureMm`,
   `soilNSupplyLbAc`, `soilTempC`, `weatherRecord`). No `required` array.
   Argument aliases normalise via `normalizeToolArgKeys` (`fieldId`→`field_id`).
4. **Handler text.** `isAmendmentId(amendmentId)` rejects unknown ids with
   `UNKNOWN_PRODUCT`; otherwise `applySoilAmendment(state, fieldId, amendmentId,
   state.clock)` is called with **no** options object.
5. **Identity/duration authority.** `AMENDMENT_PROFILES.biochar` is the single
   profile source: 730-day persistence. `amendmentDurationDays` reads authored
   `durationDays` first, then legacy `untilDay - appliedDay`;
   `isActiveAmendment` compares the ordinal
   `appliedYearIndex*365 + appliedDay + durationDays` against
   `clock.yearIndex*365 + clock.day`.
6. **Price.** `catalogAmendmentPriceCentsPerAcre('biochar')` finds the JSON row
   whose `base_price.unit === 'acre'`; missing row returns `UNKNOWN_PRODUCT`.
   The profile's `costCentsPerAcre` is not consulted at charge time.
7. **Persisted state.** None at this stage; the profile is a module constant and
   the catalog row is validated at load.
8. **Invariants.** `invariants-extra.ts` (L566-L578) requires
   `isAmendmentId(record.amendmentId)`, `appliedDay ∈ [1,365]`,
   `untilDay ∈ [appliedDay, 730]` and at most `MAX_AMENDMENTS_PER_FIELD` (6).
9. **NAV / ledger.** No posting; identity only.

## Findings in this stage

- **B-6 (Medium)** — duplicate price authority and catalog bypass: profile
  `costCentsPerAcre` (9800) vs `soil_amendment.json` (9800) vs
  `context.catalog` (never read by the handler). `get_observation`'s
  `amendmentProfile.profiles[].costCentsPerAcre` shows the profile constant while
  `get_input_market` and the actual charge use the JSON row (including bulk
  discount and macro/shock multipliers). A changed catalog price or a
  non-default run bundle silently diverges from what the agent is shown.
- **B-7 (Medium)** — the generated schema advertises `from_day`, `to_day`,
  `limit`, `year_index`, `zone_id`, `inventoryLotId` and unmodelled soil/weather
  keys; the handler ignores them (only the four soil/weather groups are echoed).
- **B-1** touches this stage only through the `OUT_OF_WINDOW` refusal code
  (see Stage 3/7).

## Gate result

- **Exposed**: yes — one registry entry each, no duplicate or shadow
  registration, provider-visible, exported schema admits `field_id` /
  `amendment_id` via aliases.
- **Catalog/provenance**: yes — validated JSON row with explicit
  estimate/low provenance; the 730-day duration is engine-owned, not catalog
  data.
- **Price authority**: duplicated (B-6); no caller price or quantity accepted
  (passes the no-forgery gate).
