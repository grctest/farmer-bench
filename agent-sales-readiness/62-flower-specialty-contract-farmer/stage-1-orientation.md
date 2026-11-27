# Stage 1 — Orientation

Before delivering to a slot the agent needs programme terms, required documents, identity/variety requirements, delivery slots and settlement status. The reads exist for grain programmes; no florist programme is discoverable.

## What works

- `buildObservation` (`observe.ts:2280`) publishes opportunities with enabling tools (`observe.ts:59-81,2424-2438`), including `sell_specialty_ip`, `sign_marketing_contract` and `specialty_sale` slots, and `get_specialty_terms` returns the full published programme row (`markets-specialty.ts:738-767`).
- `get_market_offers` (`tools/registry/observe.ts:1550`) appends specialty contract documentation rows (`observe.ts:156`), so filed documents are readable.
- `get_market_standing` (`market-channels.ts:266-285`) publishes `counterpartyStanding` and `directSales`; `get_forward_contracts` (or equivalent in `quotes.ts`) publishes contract rows with delivery slots.
- `buildSalesObservationSlices` publishes grade, quantity, traceability and spot quote for each lot (`observe-views.ts:584-664`), which a contracted flower lot would inherit.

## What is broken or missing for an AI agent

- `get_specialty_terms` resolves through `specialtyProgrammeTerms` (`specialty-contracts.ts:907-917`), which throws `unknown specialty programme` for any florist id; a `programmeId` of `florist_recurring` cannot be read.
- `sign_specialty_contract` calls `specialtyProgrammeTerms(programmeId)` at `markets-specialty.ts:413`, so the same throw blocks signing before any slot is booked.
- No variety identity field for flowers exists: `SpecialtyIdentityRecord` (`specialty-contracts.ts:936-952`) carries `approvedSkuId`, isolation, cleanout, off-type, refuge and audit fields keyed to seed SKUs, not flower varieties.
- No `sunflower_flowers` crop or bunch product exists in the catalog, and no `supplier`/seed SKU for a florist variety.

## How to fix

1. Add a `florist_recurring` row to `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:610`) with documents, variety ids, premium, delivery day and provisional provenance.
2. Add a `varietyId` field to `SpecialtyIdentityRecord` (`:936-952`) and validate it against the programme's approved varieties in `specialtyIdentityGates` (`:971-1026`).
3. Expose the new programme through `get_specialty_terms` (`markets-specialty.ts:738`) and `get_market_offers` (`observe.ts:1550`).

## Evidence

- `src/farmbench/engine/observe.ts:2280,59-81,155,2424-2438`; `tools/registry/markets-specialty.ts:413,738-767`; `engine/specialty-contracts.ts:907-917,936-952`; `tools/registry/observe.ts:1550`; `engine/observe-views.ts:584-664`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('get_specialty_terms', { programmeId: 'florist_recurring' })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-10); source-predicted: `unknown specialty programme` throw at `specialty-contracts.ts:914`. [[lat.md/tool-catalog#Observation and memory]]
