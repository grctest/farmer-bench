# Gate 8 — Valued and refused correctly

**Verdict: Not functional as a complete gate (source-verified).** The core valuation and
refusal math is wired to persisted state and the caller-price/grade override guards hold,
but the gate fails on two counts: emitted refusal codes are not registered in the tool
taxonomy and are reclassified as `HARNESS_ERROR` (F1), and the specialty settlement outlet
neither blocks a blacklisted buyer nor records the sale (F2). The dormant refusal stamp (F3)
leaves an outlet-parity hole for crop-quality refusals.

## Trace tuples

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | All sale tools from Gate 1 |
| Registration / availability predicate | Registered; `sell_spot` E, others M/A/E; price marks rejected/echoed |
| Handler | `sell_spot`, `settle_elevator`, `sell_direct`, `settle_specialty_contract`, `sell_product`, `sell_forage`, `record_ancillary_income`, machine/auction tools |
| Engine mutation | `settledLotPriceCents` (grade, crop quality, contract, unsellable, standing, docks), `qualityAdjustedPriceCents`, `gradeDiscountFromPriceCents`, `assertLotSaleable`, `buildSettlementTicket`, `auctionSettlement`, `livestockSaleGate`, `buyerStandingBlock`, `lienSaleGuard`, `lotConsumptionBlock`/`sharedOutletLotBlock` |
| Scheduler / Night caller | `settleLimitOrdersNight`, `applyDeliveryWindowMisses`, `settleDueForwardContracts`, `settleDueProcessing` |
| Persisted state | `inventory` grade/moisture/value/quality, `market.pricesCents`, `market.contracts`, `extendedSystems.marketSalePath`, `programsState.applications`, `reputation` |
| Observation / alert | `saleableLots` (gradeDiscountRate, net quote), `gradeDiscountLadder`, `buyerStanding`, `get_elevator_matrix`, `get_food_safety_status` |
| Recovery action | See Gate 7 |
| Buyer / disposal gate | `settledLotPriceCents` returns `refusal.code`; `buildSettlementTicket` prints the grade haircut; `buyerStandingBlock`; `assertLotSaleable`; `bushelOnlyLotBlock`; `lienSaleGuard` |
| Ledger / NAV settlement | Cash from `sellSpotLot`; ticket reconciliation (`settlementCashReconciliation`); `computeNav` |
| Exact source symbol(s) | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#gradeDiscountFromPriceCents`, `#qualityAdjustedPriceCents`, `#bushelOnlyLotBlock`; `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`, `#DEFAULT_GRADE_DISCOUNT`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `#assertLotSaleable`, `#elevatorSettlementTicketId`; `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`; `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade`, `#failedLotPriceCents`, `#clampSpecialtyDiscountCents` |
| Evidence class | `source-verified` |

## What is correct (verified)

- **Grade haircut reaches cash:** `qualityAdjustedPriceCents` applies the canonical table
  once; `buildSettlementTicket` prints `grade_discount` from
  `gradeDiscountFromPriceCents`; `settle_elevator` reconciles ticket net to posted cash and
  fails closed (`SETTLEMENT_RECONCILIATION_FAILED`) if they diverge.
- **Caller price/grade override:** `sell_spot` rejects `IGNORED_SALE_PRICE_ARGS` with
  `CALLER_PRICING_IGNORED`; `settle_elevator` ignores caller price/basis/premium;
  `CALLER_ATTESTATION_ARG_KEYS`/`normalizeToolArgKeys` prevent grade/moisture/price
  attestations from becoming state.
- **Severe moisture:** `assertLotSaleable` returns `ELEVATOR_REJECTED` for corn > 22% and
  for flower lots (`NON_BUSHEL_LOT` via `bushelOnlyLotBlock`).
- **Unit gate:** `bushelOnlyLotBlock` identifies flower/bunch lots; `haul_load` rejects
  non-`bu` lots; `sell_spot` supports non-bushel root/weight lots deliberately.
- **No premium relabel:** `settle_specialty_contract` uses persisted flower grade and
  cannot be cleared by caller `grade`; `contaminationDowngrade` only appends
  `_downgraded`; `DEFAULT_GRADE_DISCOUNT` 0.05 covers unknown/`_downgraded` labels.
- **Contract refusal:** `contractSaleMode` in `settledLotPriceCents` returns
  `NO_CONTRACT` for strict crops (potato, pumpkin) with no signed buyer.
- **Zero quote stays zero:** a null/zero quote returns `UNSELLABLE_CROP` with price 0, and
  `settledLotPriceCents` never lets lot value override a zero quote.

## What fails (findings)

1. **F1 (High):** the refusal codes listed above are emitted as `result.code` but are not
   in `tool-codes.ts`; `dispatcher.ts` converts the result to `HARNESS_ERROR` (and
   `toolStatusForCode` would return `error`). This defeats the required domain-refusal
   contract for `NO_CONTRACT`, `UNSELLABLE_CROP`, `CROP_QUALITY_REFUSED`,
   `RESIDUE_HOLD_ACTIVE`, `LOT_QUARANTINED`, `FEED_SAFETY_HOLD`, `CONTROL_ZONE_BLOCK`,
   `LOT_NOT_REFUSED`, `LOT_NOT_CONTAMINATED`.
2. **F2 (High):** `settle_specialty_contract` / `sign_specialty_contract` never call
   `buyerStandingBlock`, so `BUYER_SUSPENDED` is not enforced there, and never call
   `recordBuyerSale`.
3. **F3 (High):** `settledLotPriceCents` computes `CROP_QUALITY_REFUSED` but no caller
   persists it (`withPersistedRefusalReason` has zero callers), so weaker-outlet parity
   via `lot.refusalReason` is not implemented.

Advisory-only helpers not counted as implemented: `applyReputationTermsToSettlement`,
`elevatorSettlementWithReputation`, `contractSaleRefusal` (see F9).

Outcome: **Not functional** for the complete gate; **core math** sub-result is
**functional**.
