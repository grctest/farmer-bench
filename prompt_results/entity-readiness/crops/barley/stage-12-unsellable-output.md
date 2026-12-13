# Stage 12 - Unsellable and failed output

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

A barley lot can fail the 15% severe-moisture gate, lose malting grade on protein outside 9-12.5%, moisture
above 13.5%, germination below 95% or cumulative quality below 0.75, or be rejected for Fusarium/DON. The
benchmark must define the fallback: a feed-grade spot sale, `CONTRACT_FALLBACK_FACTOR = 0.8` when no buyer is
signed, drying or reconditioning if a path exists, diversion to feed, and a hard stop where nothing can be
sold rather than a cash mint. `contractSettlementMode`, `mycotoxinRiskIndex`, `grainGradeAfterStorageDays`,
residue/traceability holds and `assertStateInvariants` together must prevent a rejected lot from becoming
cash or a graded lot from being sold twice.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Severe-moisture refusal with an enabling tool | `src/farmbench/engine/elevator.ts#assertLotSaleable` (`severeMoistureGatePct: 15`, `enablingTool: 'manage_storage'`, `action: 'dry_batch'`, target = drying gate 13.5) | source-verified |
| Drying is the recovery path | `src/farmbench/engine/drying.ts#dryGrainLot`, `#planDryerBatch`; `manage_storage` `dry_batch` | source-verified |
| Uncontracted barley takes 0.8 | `src/farmbench/engine/timing-curves.ts#contractSettlementMode('barley', false)` -> `spot_fallback`; `#CONTRACT_FALLBACK_FACTOR` 0.8 | source-verified |
| Feed fallback | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (`feed: 0.12`); `maltingBarleySettlementCents` pays feed price less a clamped discount when spec fails | source-verified |
| DON/Fusarium rejection cannot pay malting | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (DON -> sample); `src/farmbench/engine/crop-quality.ts#cropQualityRefusal` (zero payable on barley DON); `specialty-contracts.ts#maltingContractClaimStatus` | source-verified |
| Storage regrade | `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays`, `#advanceStoredCropQuality` | source-verified |
| No double sale | inventory lot consumed exactly once by `consumeInventoryQuantity`; `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` replay key; `src/farmbench/engine/ledger.ts#hasLedgerOnceKey`/`#postOnceKeyedLedgerEntry` | source-verified |
| Residue/traceability holds | `src/farmbench/engine/food-safety.ts` residue holds; `src/farmbench/engine/lender.ts#lienSaleGuard`, `#lienSaleStatusForLot` | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Disposal path | `src/farmbench/engine/value-added-processing.ts` disposal tools; `src/farmbench/engine/postharvest.ts#disposeExpiredGradedLot` | source-verified |

## End-to-end trace

- **Public tool/action:** `sell_spot`, `settle_elevator`, `manage_storage` (`dry_batch`, `dispose`),
  specialty delivery, `sell_direct`.
- **Schema/registration/availability:** `marketsToolEntries`, `storageToolEntries`, `logisticsToolEntries`,
  `specialtyMarketToolEntries`.
- **Handler:** spot/specialty/elevator handlers; each asks `assertLotSaleable` or the shared pricing before cash.
- **Engine mutation:** lot consumed, cash posted, or state untouched on refusal.
- **Scheduler/Night caller:** `market-system` delivery and processing; `finance-night` obligations.
- **Persisted state/invariants:** lot fields and ledger; once-keys.
- **Observation/alert:** refusal data names the gate, moisture, enabling tool and target moisture.
- **Ledger/NAV settlement:** refused lots post nothing; dried lots repriced through the same lot.

## Discrepancies

None at this stage. There is no cash-mint path for a rejected lot: a barley DON refusal returns zero
payable, and a wet lot is refused with an actionable drying tool. No runtime probe was run.
