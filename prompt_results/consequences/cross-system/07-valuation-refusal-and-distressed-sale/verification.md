# Verification - valuation, refusal and distressed sale

## Source-derived checks performed
- Read `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (460-549, 550-669).
- Read `src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement`/`#elevatorSettlementWithReputation` (1295-1364).
- Read `src/farmbench/engine/marketing-contracts.ts#settleDueCollections`, `#settleDueForwardContracts` (315-371, 830-889).
- Read `src/farmbench/tools/registry/market-channels.ts` appeal path (340-399).
- Read `src/farmbench/engine/scheduler/carry-over.ts` (cancel parity on absolute days).
- Grepped `buyer_default` across `src/farmbench`: builder, two readers, clear path, no writer.
- Confirmed symbol existence: `buyerStandingBlock`, `getBuyerStanding`, `buyerStandingKey`, `recordBuyerSale`; `contractSaleRefusal`, `unsellableCropRefusal`, `gradeDiscountFromPriceCents`, `qualityAdjustedPriceCents`; `processorSlotLedgerKey`, `withProcessorSlotBooking`, `processorDeliveryAcceptance`, `processorCapacityGate`; `lienSaleGuard`, `lienSaleStatusForLot`, `fishLienSaleGuard`; `customWorkCompletionKey`, `isCustomWorkSettled`, `recordCustomWorkSale`; `preventedPlantingPaidKey`, `preventedPlantingClaimKey`, `indemnityCentsFromPolicy`.

## Replay / year-boundary assertions
- Grade/hold/withdrawal/standing/liens persist in state; there is no day-365 premium regrade path in the sampled readers.
- The buyer-default branch cannot fire, so its year-boundary behaviour is moot (F-07-01).

## Explicit non-re-probed statements
- No tests, lint, typecheck, `lat check`, full check, dispatcher probe or provider were run.
- All verdicts are source-derived; no runtime sale path is claimed.
