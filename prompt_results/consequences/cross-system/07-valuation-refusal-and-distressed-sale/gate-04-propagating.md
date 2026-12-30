# Gate 4 — Propagating

**Verdict: Partially functional.** Real coupling exists across bins, buyer standing,
elevator queue, processor capacity, collateral and shared NAV. Two missing propagation edges
are source-verified: specialty/forage/product outlets do not consume buyer standing (F2),
and the crop refusal stamp does not propagate to weaker outlets (F3).

## Trace tuples

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | `sell_spot`, `settle_elevator`, `sell_direct`, `settle_specialty_contract`, `sell_product`, `schedule_delivery`, `haul_load`, `pledge_collateral`, `release_lien`, `send_to_processing`, `manage_livestock` |
| Registration / availability predicate | Registered catalog; state/domain filtered |
| Handler | Same handlers as Gate 1; `finance-credit.ts` for `pledge_collateral`/`release_lien`; `community.ts` for co-op/donation |
| Engine mutation | `binGradeAfterMixing` + `moistureSpread` across lots sharing a structure; `applyDeliveryWindowMisses` standing change for one buyer; `unifiedElevatorQueueBu` / `unifiedQueueIdleCostCents` sharing NPC + farm slots; `processorSlotLedgerKey` per processor-day; `borrowingBaseFromState` / `eligibleCollateralCents`; `recordBuyerSale` on one buyer |
| Scheduler / Night caller | `market-system.ts` Night: `applyDeliveryWindowMisses` mutates `counterpartyStanding`; `settleDueProcessing`; storage heating/degradation; `unifiedQueueIdleCostCents` in `settle_elevator` |
| Persisted state | `inventory[].originStructureId`/`storageStructureId`; `extendedSystems.marketSalePaths.counterpartyStanding`; `elevator.settlements`; `extendedSystems.processorSlotLedger`/`processorDeliveryUsage`; `programsState.applications`; `reputation.counterparties` |
| Observation / alert | Bin-mixing dockage in `saleableLots`; `buyerStanding` view and blacklist alert; `get_elevator_matrix`; `get_elevator_slots`; `get_processor_queue`; `get_nav_breakdown`; `get_market_standing` |
| Recovery action | Splitting/drying a shared bin; appeal a blacklisted buyer; wait out processor capacity; release lien; re-run at a different buyer |
| Buyer / disposal gate | Shared gates (except the F2/F3 gaps): `buyerStandingBlock` on main outlets; `sharedOutletLotBlock` on alternate outlets; `lienSaleGuard`; `fishLienSaleGuard` |
| Ledger / NAV settlement | All propagated effects eventually post via `postLedgerEntry`; shared NAV is `computeNav`; `forcedLiquidationNav` for terminal |
| Exact source symbol(s) | `src/farmbench/engine/elevator.ts#binGradeAfterMixing`; `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`, `#unifiedQueueIdleCostCents`; `src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey`, `#processorBookedHead`; `src/farmbench/engine/lender.ts#eligibleCollateralCents`, `#borrowingBaseCents`; `src/farmbench/engine/scoring.ts#computeNav` |
| Evidence class | `source-verified` |

## Propagation paths that are real

1. **Lot → bin mates:** `moistureSpread` reads every peer with the same
   `originStructureId`/`storageStructureId` and applies `binGradeAfterMixing` to both.
2. **Buyer → all later sales:** `applyDeliveryWindowMisses` writes one
   `counterpartyStanding[buyer]`; `getBuyerStanding` blends it with reputation; every
   `settledLotPriceCents` call using that buyer's score changes price.
3. **Queue → all farm lots / NPC:** `unifiedElevatorQueueBu` combines farm + NPC bookings;
   `unifiedQueueIdleCostCents` charges time in queue and `DELIVERY_DEFERRED` blocks.
4. **Processor day → all processor deliveries:** `processorSlotLedgerKey` and
   `processorBookedHead` bind daily capacity per processor; overflow is refused
   (`DELIVERY_REJECTED`/no slot) before any head removal.
5. **Pledge → borrowing base and sale guard:** the same `applications` markers feed
   `eligibleCollateralCents` and `lienSaleGuard`; selling a pledged asset is refused until
   release, and NAV retains the liability.

## Missing propagation edges (findings)

- `settle_specialty_contract` ignores `buyerStandingBlock` and does not call
  `recordBuyerSale` (F2) — buyer suspension does not propagate to this outlet.
- `lotGradeHoldQuarantineBlock` reads `lot.refusalReason`, but no live path writes it (F3)
  — a crop refusal does not propagate to donation/insurance/collateral.
- `forcedLiquidationNav` is not executed by any outlet (F5) — forced distress does not
  propagate into a sale.

Outcome: **Partially functional**.
