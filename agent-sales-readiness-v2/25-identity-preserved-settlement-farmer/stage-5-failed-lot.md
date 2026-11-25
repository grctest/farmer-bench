# Stage 5 — Failed lot

The agent needs a failed gate to discount or reject the lot, with `FAILED_LOT_DISCOUNT_CENTS_PER_BU` applied. **Works:** failed gates return `IDENTITY_GATES_FAILED` with no settlement, and a non-conforming paid settlement uses the 40¢/bu discount in `failedLotPriceCents`; the residual is that the contamination downgrade is priced but not persisted on the lot.

## What works

- `FAILED_LOT_DISCOUNT_CENTS_PER_BU = 40` and `failedLotPriceCents(commodity, 40)` (`src/farmbench/engine/specialty-contracts.ts:289-307`) are consumed by `identityPreservedSettlementCents` on the `passedSpec === false` branch (`:336`). [[lat.md/compliance-trade#Specialty contracts and identity preservation]]
- When persisted gates exist and any fail, `settle_specialty_contract` returns `IDENTITY_GATES_FAILED` with `failed: specialtyIdentityFailures(gates)`, the full gate/identity record and `settlementCents: 0` (`src/farmbench/tools/registry/markets-specialty.ts:967-986`) — no cash is posted for a gated failure.
- Without any contract or identity, `SPECIALTY_PROGRAMME_REQUIRED` is returned with `settlementCents: 0` (`:930-946`), and field/lot identity supplied at harvest can still enable settlement. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- Since v1, the caller `passedSpec` bypass is gone (`:987`) and `record_isolation` gives isolation a real writer (`:626-692`).

## What is broken or missing for an AI agent

- **F-02:** refuge remains waived on missing evidence, so a "failed" refuge gate cannot be demonstrated through the public surface.
- **F-06:** off-type is recomputed from seed purity, so a sampled high off-type lot may still pass and avoid the discount.
- The contamination downgrade is computed (`contaminationDowngrade`, `specialty-contracts.ts:180-186`) and now used in the pricing call (`markets-specialty.ts:1014,1050`), but the downgraded grade is not persisted on the lot — later reads still show the original grade.
- The malting path rejects a missing spec with `MALTING_SPEC_REQUIRED` (`:1124-1145`) and falls back to feed price when spec fails (`:1146+`), which is a separate failed-lot mechanism from IP. [[lat.md/marketing-channels#Specialty contracts]]

## How to fix

1. Make refuge fail closed and use persisted sample evidence (F-02/F-06) so failed gates actually block the premium.
2. Persist the downgraded grade on the lot when `contaminated:true`, so observation and later sales see the haircut.
3. Add a seeded test that a failed gate produces `IDENTITY_GATES_FAILED` with zero settlement and that a paid non-conforming IP settlement is exactly 40¢/bu below the commodity price. [[lat.md/validity#Publication gates]]

## Evidence

`src/farmbench/engine/specialty-contracts.ts:180-186,289-337`; `src/farmbench/tools/registry/markets-specialty.ts:930-946,967-986,1014,1050,1124-1145`; `src/farmbench/engine/market-sale-paths.ts:22-37`. Probe unavailable (shared-mount EIO), see folder README.
