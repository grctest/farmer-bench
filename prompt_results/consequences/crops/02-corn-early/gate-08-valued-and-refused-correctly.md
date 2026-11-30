# Gate 8 — Valued and refused correctly (corn_early)

All hybrid outlets consume the same grade, moisture, mycotoxin, ceiling and IP truth; no alias may upgrade a lot or override the 195 bu/ac ceiling.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `sell_spot`, `settle_elevator`, contract and specialty-IP tools publish schemas; `sell_product` redirects bushel-only crop lots away from livestock aliases. | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` |
| Registration/availability predicate | Markets/logistics/specialty groups registered; specialty sale requires `ip_corn` documents in state. | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` |
| Handler | `sellSpotLot` re-prices a sample lot at the engine quote regardless of caller price; `identityPreservedSettlementCents` applies IP premium only when gates pass. | `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` |
| Engine mutation | `effectiveGradeForLot` shares the single sale-grade gate; harvest stores `productId: corn_early`, `moisturePct`, `grade`; `settledLotPriceCents` caps lot basis at the graded quote. | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/crop-completion-harvest.ts` |
| Scheduler/Night caller | Night limit fills and `advanceStoredCropQuality` regrade in place; `marketCrop`/`#buildSettlementTicket` alias price only. | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/markets.ts#marketCrop`, `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Persisted state | Hybrid lot `productId`, grade, moisture, wet clock, `donRiskPct`, and IP document records persist and are consumed at sale. | `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` |
| Observation/alert | `grainStorageRiskReadout` publishes `sampleGradeSuspected`; IP document deadlines published by `observeToolEntries`. | `src/farmbench/engine/drying.ts#grainStorageRiskReadout`, `src/farmbench/tools/registry/observe.ts#observeToolEntries` |
| Recovery action | Drying/aeration lower the index only through paid state changes; IP cleanout logs restore eligibility only when truthfully filed. | `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct`, `src/farmbench/engine/specialty-contracts.ts#isApprovedSeedSku` |
| Buyer/disposal gate | Corn profile committed thresholds (drying 15%, severe 22%, safe 13–15%) apply via alias in `#buildSettlementTicket`; `GRADE_DISCOUNTS['sample'] = 0.15`; IP off-type tolerance 0.02. | `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`, `src/farmbench/engine/specialty-contracts.ts#OFF_TYPE_TOLERANCE_PCT` |
| Ledger/NAV settlement | `sellSpotLot` consumes inventory once and posts cash; `assertStateInvariants` guards quantities. | `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Gaps: `MISSING — corn_early alias in [[src/farmbench/engine/drying.ts#effectiveGradeForLot]]`; the price aliases to corn but the grade gate does not. For the specific corn profile, `mycotoxinCoefficientForProfile` resolves to 1 (safe 15%, test weight 56), so the numeric index matches the default; the divergence is structural and manifests through the uncleared wet clock. `MISSING — runtime proof that [[src/farmbench/engine/specialty-contracts.ts#isApprovedSeedSku]] normalizing seed-corn_early to seed-corn cannot mint an IP premium for a genuinely off-type hybrid lot`; `specialtyIdentityGates` and `offTypeToleranceMet` are the source-side defence. The 195 bu/ac ceiling is not overridden by any alias inspected in the settlement path.

Verdict: Partially functional
Evidence class: source-verified + committed-artifact
