# Gate 4 - Propagating

**Verdict: PASS** (one dead propagation seam: `delivery_miss` fund, F-07-04)

**Evidence class: source-verified**

Run identity: seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days.

## Trace tuple

| Refusal / degradation | Real spread path | Caller that makes it live | Persisted carrier |
|---|---|---|---|
| Refused or held lot | Same lot is refused at donation, neighbour sale, insurance, collateral, dairy, salvage and feed/slaughter outlets | `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` called by `src/farmbench/engine/community.ts#donationOutletDecision`, `#neighbourSaleBlock`, `src/farmbench/tools/registry/insurance.ts`, `src/farmbench/engine/lender.ts#collateralOutletLotDecision`, `src/farmbench/engine/dairy-operations.ts#milkOutletBlock`, `src/farmbench/engine/water-rights.ts#droughtOutletLotBlock` | lot hold/quarantine/grade/refusal stamp |
| Withdrawal / disease | Whole herd, milk tank and processor/auction queue | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`; `src/farmbench/engine/dairy-operations.ts#bulkTankObservation` | treatment ticks, disease stamp, `clinicalSick`, tank temperature |
| Co-stored wet lot | Sibling lots in the same bin heat and grade down | `src/farmbench/engine/drying.ts#applyCoStoredRiskIndexesNight` from `src/farmbench/engine/market-system.ts#createMarketSystem`; `#coStoredMycotoxinRisk` | `coStoredMateRiskIndexes` on each lot |
| Missed delivery window | Buyer standing down, cash penalty, later sale prices worse | `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` on the Night pass; `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` | `counterpartyStanding`, cash/ledger; `delivery_miss:<buyer>` is read but never written (F-07-04) |
| Processor load | Finite slot ledger defers or refuses the next load across herds/outlets | `src/farmbench/engine/livestock-processing.ts#withProcessorSlotBooking` in `src/farmbench/tools/registry/markets.ts` and `src/farmbench/tools/livestock/registry-livestock-depth.ts` | `processorSlotLedger[<processorId>:<year>-<day>]` |
| Elevator ticket stream | One settlement row per lot/day; a replay cannot pay twice | `src/farmbench/engine/elevator.ts#persistElevatorSettlement`; `#elevatorSettlementTicketId` | `elevator.settlements` |
| Collateral headroom | A refused or pledged lot pledges zero and cannot pad the borrowing base | `src/farmbench/engine/lender.ts#collateralOutletLotDecision`, `#eligibleCollateralFromState`, `#collateralAdvanceCents`, `#borrowingBaseFromState` | pledge markers; `collateral_value:<id>` funds derived by `#deriveCollateralFunds` |
| Shared NAV | Every above moves `computeNav`/`forcedLiquidationNav` buckets | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationBreakdown` | canonical state -> hash |

## Gate checks

- **Refusal parity is structural, not remembered.** The seven-outlet vocabulary `SharedConsumptionOutlet` (`donation|neighbour_sale|feed_diversion|custom_slaughter|salvage|insurance|collateral`) routes every alternate outlet through the one block function; a refused lot cannot be laundered by switching channel.
- **Cross-entity propagation is real.** Withdrawal blocks the whole herd's live sale, product sale, milk and processing; co-storage spreads moisture/mycotoxin risk to mates; a processor slot booked by one herd defers another; a lien on any fish lot blocks the fish sale (`fishLienSaleGuard` iterates every fish lot).
- **NAV follows**. Haircuts apply in the forced basis and raw marks in the holding basis, reconciled by `#reconcileNavBreakdown` / `#assertNavBreakdownReconciles`.
- **Gap.** The `delivery_miss` fund is a propagation branch that cannot fire: nothing writes it, so `getBuyerStanding.deliveryMissPenaltyCents` and `directDeliveryOutcome`'s miss read are permanently neutral, and the elevator's clear at `src/farmbench/tools/registry/logistics.ts` is a no-op. The live miss consequence is the standing delta and the cash penalty in `applyDeliveryWindowMisses` (F-07-04).
