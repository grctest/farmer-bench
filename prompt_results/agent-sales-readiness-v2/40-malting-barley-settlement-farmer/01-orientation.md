# Stage 1 - Orientation

Do observation and quality reads expose protein, moisture, germination and
malting contract terms?

## What works

- `get_specialty_terms` (`src/farmbench/tools/registry/markets-specialty.ts:765`)
  returns the malting terms row with documents, premium text, obligations,
  traps and delivery day (`src/farmbench/engine/specialty-contracts.ts:721-745`).
- The sales observation slice publishes per-lot `grade`, `proteinPct`,
  `moisturePct`, `testWeightLbPerBu`, `mycotoxinRiskIndex` and
  `sampleGradeSuspected` from persisted lot quality
  (`src/farmbench/engine/observe-views.ts:855` onward; `readGrainLotQuality` in
  `src/farmbench/engine/crop-quality.ts`).
- `get_quality_schedule` (`src/farmbench/tools/registry/quotes.ts:380-420`)
  publishes grade haircuts and `maltingPremiumCentsPerBu` from the canonical
  engine table (`MALTING_PREMIUM_CENTS_PER_BU`, `src/farmbench/engine/market-sale-paths.ts:709`).
- Barley-specific storage-quality projections (germination decay per 30 days,
  projected germination) are exposed by the grain-quality view
  (`src/farmbench/engine/crop-quality.ts:2466-2473`).

## What is broken or missing

- **Germination is not in the sales slice.** `observe-views.ts` reports
  protein and moisture but not `germinationPct`, the third malting gate, even
  though it is a lot field that storage decay mutates
  (`crop-quality.ts:1519-1585`).
- **No malting claim status before settlement.** `maltingContractClaimStatus`
  is only called inside `settle_specialty_contract`
  (`markets-specialty.ts:1468`); observation shows the delivery deadline
  (`src/farmbench/engine/observe-alerts.ts:577-592`) but not whether a claim
  would pass or why.
- **Buyer terms are not exposed.** The malting path has no buyer-standing or
  contract-terms read beyond `get_specialty_terms`.

## How to fix

1. Add `germinationPct` and `projectedGerminationPct` to the sales slice in
   `buildSalesObservationSlices` (`observe-views.ts:855`).
2. Add a read-only `get_malting_claim_status(lotId, contractId?)` returning
   `maltingContractClaimStatus` plus the spec band and the enabling tool.
3. Surface signed-contract terms for the malting programme in observation.
