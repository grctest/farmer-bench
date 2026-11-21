# Stage 1 - Orientation

## Intended behavior

An agent must be able to discover, from read-only public tools, the specialty programme offers and their paperwork/premium/obligations, the available profit levers (including a specialty-sale lever), seed SKU and refuge information, the crop guide, N guidance for malting protein, contractor rates, and payable deadlines. `lat.md/compliance-trade#Specialty contracts and identity preservation` and `lat.md/marketing-channels#Specialty contracts` define the programme narrative; `lat.md/tool-catalog#Info, compliance, and systems` documents `get_profit_levers`; `lat.md/crops#Nutrients and fertilizer` and `lat.md/machinery-labor#Contractor capacity` define the guidance/rate seams.

## What works now (all probe-verified on seed 1)

- `get_specialty_terms` with no argument lists all five programmes (`ip_corn`, `ip_soybean`, `malting_barley`, `high_oleic_soybean`, `ethanol_processor`); with `programmeId: 'malting_barley'` it returns the full contract text: documents, approved SKUs (`seed-barley`), premium text, obligations (protein 9-12.5%, moisture <=13.5%, germination >=95%) and traps. Source: `src/farmbench/tools/registry/markets-specialty.ts:484-525` (`get_specialty_terms`), `src/farmbench/engine/specialty-contracts.ts:430-542` (`SPECIALTY_PROGRAMME_TERMS`, `specialtyProgrammeTerms`).
- `get_profit_levers` now exposes `specialty_sale` -> `settle_specialty_contract` (`src/farmbench/engine/profit-opportunities.ts:41-45`). The availability predicate was broadened beyond the `VAL-LOT-` prefix to any `malting`-grade, `programmeId`/`contractId`-bearing, or barley-product lot (`src/farmbench/engine/profit-opportunities.ts:304-313`). Probe P4-B confirmed the lever appears with a plain harvested `L-*` barley lot. **This closes v2 F-08.**
- `get_crop_guide` returns the barley GDD target and bulletin (`src/farmbench/tools/registry/observability.ts:1005`).
- `get_malting_n_guidance` is a new read-only tool returning the protein response surface, the in-band N-rate band (probe: min 11, max 110 lb/ac for top-dress), timing uplifts (1 / 1.2 / 1.6), and germination derived from a real seed-lot record (`src/farmbench/tools/registry/observability.ts:1111-1177`). It calls `barleyProteinPctFromNitrogen` (`src/farmbench/engine/crop-nutrients.ts:103-121`). **This closes the guidance half of v2 F-09.**
- `get_market_offers` publishes the barley base price (450c) and price profile (`src/farmbench/tools/registry/observe.ts:1321`).
- `get_contractor_market` returns real weekly quotes and remaining capacity for `combine_harvest` (`src/farmbench/tools/registry/machinery.ts:758`); `get_contractor_rate` returns a rate when given `baseCents` and `remainingCapacityPct` (`src/farmbench/tools/registry/markets.ts:720-741`; probe P4-C returned 3500c). Calling it with an `operation` label alone yields `CONTRACTOR_UNAVAILABLE` - an argument-shape nuance, not a defect.
- `get_observation` publishes opportunities and forward-contract deadlines (`contract_delivery`, `contract_payment` from `state.market.contracts`, `src/farmbench/engine/observe.ts:1639-1652`). **v2 F-12 stays fixed.**

## What is broken or missing now

- NEW N-03 (Medium): specialty programme contracts live on the `signedSpecialtyContracts` extended seam (`src/farmbench/tools/registry/markets-specialty.ts:63-67`), not in `state.market.contracts`. The deadline scanner in `buildObservation` reads only the latter, so a signed specialty contract's delivery/payment deadline is never surfaced in the briefing. An agent must remember the day itself or call `reserveSlot` at settlement to materialise a dated delivery item.
- The `specialty_sale` lever's relevance weight still keys only on `lot.grade === 'malting'` (`src/farmbench/engine/profit-opportunities.ts:473-474`), so an IP corn/soybean lot that has not been graded `malting` is available but never promoted to the top-four opportunity slice. Advisory.

## Exact fixes

1. Extend `buildObservation` (`src/farmbench/engine/observe.ts:1639-1652`) to also read `state.extendedSystems?.signedSpecialtyContracts?.contracts` and emit a `contract_delivery` deadline from a stored delivery day (see stage 2 fix N-03).
2. Widen `opportunityRelevance` for `specialty_sale` (`src/farmbench/engine/profit-opportunities.ts:473-474`) to any lot with `specialtyIdentity`/`programmeId`/`contractId`, not just `grade === 'malting'`.
