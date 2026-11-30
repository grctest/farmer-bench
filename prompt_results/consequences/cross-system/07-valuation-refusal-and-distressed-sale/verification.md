# Verification — valuation, refusal and distressed sale (source-only)

No runtime was probed. No tests, lint, typecheck, `lat check`, full check chains or live providers were run. Runtime is not re-probed and no hashes are recorded because no authorized dispatcher probe was executed.

## Run identity

Seeds 1, 2, 3; ruleset `standard`; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days (730 days for carryover, default markers, standing and year-boundary claims). No runtime probe, no tests, no lint, no typecheck, no `lat check`, no full check chains, no live providers.

## Source checks performed

- Read the prompt file, the shared consequence contract (`prompts/consequences/README.md`), and the non-test `lat.md/` implementation map (`tool-catalog.md`, `marketing-channels.md`, plus registry and engine docs).
- Read current source anchors in `src/farmbench/engine/elevator.ts`, `src/farmbench/engine/market-sale-paths.ts`, `src/farmbench/engine/grade-discounts.ts`, `src/farmbench/engine/specialty-contracts.ts`, `src/farmbench/engine/buyer-standing.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/livestock-processing.ts`, `src/farmbench/engine/livestock-value.ts`, `src/farmbench/engine/food-safety.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/finance.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/tools/tool-codes.ts` and the markets, market-channels, machinery-auction and finance registries.
- Every cited `src/...#symbol` was verified present in its file by read or indexed search before citing; helper-only or notice-only seams without a live caller are recorded as gaps, never as runtime-success claims.

## Symbols verified

`buildSettlementTicket`, `assertLotSaleable`, `severeMoistureDisposition`, `buyerDispositionForMoisture`, `elevatorSettlementTicketId`, `elevatorSettlementWithReputation`, `settlementTicketForLot`, `unifiedElevatorQueueBu`, `settledLotPriceCents`, `gradeDiscountFromPriceCents`, `contractSaleRefusal`, `unsellableCropRefusal`, `bushelOnlyLotBlock`, `NO_CONTRACT_CODE`, `UNSELLABLE_CROP_CODE`, `NON_BUSHEL_LOT_CODE`, `CANONICAL_GRADE_DISCOUNTS`, `DEFAULT_GRADE_DISCOUNT`, `contaminationDowngrade`, `failedLotPriceCents`, `clampSpecialtyDiscountCents`, `contractSettlementCents`, `cleanoutComplete`, `offTypeToleranceMet`, `buyerStandingBlock`, `getBuyerStanding`, `recordBuyerSale`, `REGULATOR_COMPLIANCE_WEIGHT`, `DELIVERY_MISS_PENALTY_CENTS_PER_BU`, `reputationPriceMultiplier`, `livestockSaleGate`, `lotFoodSafetyBlock`, `livestockLotWithdrawalBlock`, `postEvasionFine`, `livestockSaleEnablingTool`, `processorDeliveryAcceptance`, `processorCapacityGate`, `beefCarcassGrade`, `auctionSale`, `auctionFeeSchedule`, `removeHeadAndValue`, `recordCustomWorkSale`, `completedHarvestWorkEvidence`, `machineSaleQuoteCents`, `auctionSettlement`, `lienSaleGuard`, `borrowingBaseCents`, `eligibleCollateralCents`, `recordLienRelease`, `lotConsumptionBlock`, `herdWithdrawalActive`, `traceabilityComplete`, `apiarySaleBlocked`, `UNSOUND_LOT_GRADES`, `DOMAIN_REJECTION_CODES`, `canonicalToolCode`, `postLedgerEntry`, `assertLedgerBalanced`, `computeNav`, `forcedLiquidationNav`, `TOOL_REGISTRY`, `availableToolsForState`, `invokeTool`, `buildObservation`, `noticeEnablingTool`, `assertStateInvariants`, `stateHash`, `writeSnapshotImpl`.

## Year-boundary and replay assertions (source-derived, not executed)

- Grade stamps, holds, withdrawals, standstill, default markers, standing, liens, receivables and ticket ids are re-read by `settledLotPriceCents`, `buyerStandingBlock` and `forcedLiquidationNav` in the new year; no silent regrade or clearing at day 365 was found in the paths read.
- `elevatorSettlementTicketId`, application markers and ledger stamps give exactly-once settlement across replay; duplicate ticket, auction and custom-work completions are expected to be no-ops, with the residual dual-hook risks carried as findings 07-F2 and 07-F3.

## Not verifiable in this pass (unverified items)

- Contended processor-queue depth behavior under multi-herd load (finding 07-F1).
- Priced interaction of reputation, compliance weight and elevator settlement in one ticket (finding 07-F2).
- Duplicate completion hooks firing in the same tick as replay (finding 07-F3).
- Any claim requiring executing a sale, delivery, auction or Night tick; all runtime-success claims are explicitly not made.

## Per-gate source-check summary

| Gate | Primary symbols read | Caller level reached |
|---|---|---|
| 1 | registry entries, TOOL_REGISTRY, providerVisibleTools | registration and availability predicate |
| 2 | handler, engine mutation, persisted state | first persisted mutation |
| 3 | clamps, integer settlement, penalty and discount math | bounded progression |
| 4 | standing, reputation, capacity and queue coupling | cross-entity propagation |
| 5 | stamps, markers, liens and receivables | year-boundary persistence |
| 6 | buildObservation, noticeEnablingTool, namedDeadlines | actionable observation |
| 7 | quotes, delays, downtime and completion paths | paid bounded recovery |
| 8 | refusal, downgrade, discount and lien gates | correct valuation and refusal |
| 9 | ticket ids, claim keys, ledger and snapshot paths | durable settlement |
| 10 | forced liquidation, computeNav, bankruptcyReason | repeatable termination |
