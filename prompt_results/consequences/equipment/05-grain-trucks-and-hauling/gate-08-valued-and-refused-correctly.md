# Gate 8 - Valued and refused correctly

Run identity: seed 1, standard (`realism_v1`), full observability, baseline,
standard difficulty, pragmatist, 365 days. Opening scenario `standard`. No runtime probe.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `settle_elevator`, `sell_spot`, `sell_direct`, `donate`, `pledge_collateral`, `sell_machine`, `settle_machine_auction` |
| Registration/availability predicate | phases `M/A/E`; collateral pledge needs a real machine/structure/lot (grain needs a warehouse receipt) |
| Handler | `.../logistics.ts#settleElevator`; `.../markets-tool-sell-spot.ts`; `.../market-channels.ts`; `.../community.ts#donate`; `.../finance-credit.ts#pledge_collateral`; `.../machinery.ts#sell_machine` |
| Engine mutation | `src/farmbench/engine/markets.ts#sellSpotLot` consumes the lot and posts cash; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` prices; `src/farmbench/engine/lender.ts#lienSaleStatusForLot`/`#resolveCollateralValueCents` |
| Scheduler/Night caller | n/a (interactive), Night limit-order settlement uses the same grade gate |
| Persisted state | lot consumed, settlement record, standing, cash, collateral pledge markers |
| Observation/alert | `ignoredArgs` echoes caller price/basis/premium/inspect; `BUYER_SUSPENDED` names appeal or standing readout; `SALE_REQUIRES_LIEN_RELEASE` names `pay_off_lien`/`release_lien` |
| Recovery action | dry to the moisture gate, appeal a listed blacklist, release a lien, sell through another buyer |
| Buyer/disposal gate | `assertLotSaleable`; `effectiveGradeForLot`; `settledLotPriceCents`; `buyerStandingBlock`; `storagePestBuyerGate` |
| Ledger/NAV settlement | `crop_sales` credit, `cash`/`receivables` debit, drying fee `storage` debit; machine sale nets 3% commission + 15,000c transport; NAV machinery uses `resaleValueCents`, collateral uses the same `resaleValueCents` |
| Exact source symbol | `src/farmbench/engine/elevator.ts#assertLotSaleable`, `#buildSettlementTicket`, `#elevatorSettlementTicketId`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement` |
| Evidence class | source-verified |

## One-truth checks that pass

- Caller `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu` and `inspect`
  are ignored and echoed; the elevator price is `destinationRealizedPriceCents`
  over the engine's ranked offers plus the canonical lot settlement.
- The received lot carries DON, germination, bruise, heat damage, storage quality,
  wet holding, drying fee and origin structure; `settledLotPriceCents` re-caps
  grade from those fields, so a clean relabel cannot upgrade a suspect lot.
- A `sample`-grade lot settles at the engine quote even when the caller price is
  state-derived (`sellSpotLot` forces `authoritativePriceCents`).
- Truck sale ignores caller price, refuses leased/in-use/liened units, and prices
  from the same condition basis as NAV; auction settles through the same
  `auctionSettlement`.
- Pledged grain requires a warehouse receipt and a lien release before sale.

## One-truth checks that fail

- Payload/GVW/axle use 56 lb/bu for every crop (`crop-haul.ts#haulLoadGate`,
  `scheduler/index.ts#haulComplianceVerdict`, activation axle gate). A wheat lot
  with persisted `testWeight` 60 is valued as if 56 lb/bu, so the "refused by
  weight" decision does not consume the same quality truth as grade/moisture.
- `donate` product path never asks `lienSaleStatusForLot`/`lienSaleGuard`, so a
  pledged lot can leave the farm without lender release even though spot,
  elevator and direct refuse it.

## Verdict

**Partially functional.** Sale and machine-disposal prices are single-authority
and caller marks are ignored, but one physical limit ignores the lot's test
weight and one disposal outlet skips the lien gate.
