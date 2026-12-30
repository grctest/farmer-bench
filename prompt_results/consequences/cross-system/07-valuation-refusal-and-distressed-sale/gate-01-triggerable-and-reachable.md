# Gate 1 — Triggerable and reachable

**Verdict: Pass (source-verified), with the forced-liquidation caveat.** Every degraded,
withdrawn, encumbered or suspended condition named in the prompt can be created and reached
through a registered public tool; the exceptions are forced-liquidation execution (scoring
basis only, F5) and the advisory-only helpers listed in findings F9.

## Trace tuples

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | `sell_spot` (crop/cropId, lotId, quantity/qty; price keys rejected), `settle_elevator` (lotId/ticketId, quantityBu, dest/destination; price/basis/premium ignored), `sell_direct` (channel/buyer, crop, quantity, lotId), `settle_specialty_contract` (lotId, contractId, quantity, buyer/outlet, diversion), `sell_product` (product, quantity, channel), `sell_forage` (product, quantityKg, lotId), `haul_load` (fieldId, lotId, bushels), `manage_livestock` (action, herdId, headCount, animalIds), `send_to_processing` (headCount, herdId, pickupDay), `manage_storage` (action dry_batch / split / store), `list_machine_auction` / `settle_machine_auction` (machineId/listingId), `release_lien` (collateralId), `appeal_contract_default` (buyer, evidence), `record_ancillary_income` (offerId, workOrderId, machineId) |
| Registration / availability predicate | `TOOL_REGISTRY` assembled in `src/farmbench/tools/registry.ts`; `availableToolsForState` filters by phase, domain (`hasDomain`) and farm state; `sell_spot` is evening-only, `settle_elevator`/`sell_direct`/`settle_specialty_contract`/`sell_product` are M/A/E; unknown tools are `NOT_FOUND`/`PHASE_NOT_ALLOWED` |
| Handler | Each registry handler validates state-derived gate then mutates; all listed tools are `invoke` callbacks in `tools/registry/**` or `tools/livestock/**` |
| Engine mutation | `elevator.ts#assertLotSaleable`, `market-sale-paths.ts#settledLotPriceCents`, `buyer-standing.ts#buyerStandingBlock`, `food-safety.ts#lotConsumptionBlock` / `#sharedOutletLotBlock`, `livestock-sale-gate.ts#livestockSaleGate`, `lender.ts#lienSaleGuard` / `#fishLienSaleGuard`, `livestock-value.ts#removeHeadAndValue`, `machinery.ts#machineSaleQuoteCents`/`#auctionSettlement`, `finance.ts#recordCustomWorkSale` |
| Scheduler / Night caller | `market-system.ts#applyNightMarket` calls `applyDeliveryWindowMisses` and `settleLimitOrdersNight`; `applyDeliveryWindowMisses` posts the 8 c/bu miss and updates standing; Night storage/wet-holding degradation feeds `assertLotSaleable`; `send_to_processing` schedules `processing` receivable and `settleDueProcessing` collects |
| Persisted state | `inventory[].moisturePct`/`grade`/`quarantined`/`lotHoldUntilTick`/`valueCents`; `livestock[].treatments`/`clinicalSick`/`disease`/`quarantineUntilDay`; `extendedSystems.marketSalePaths.blacklistedBuyers`/`counterpartyStanding`; `programsState.applications`; `elevator.settlements`; `machineAuctions[]`; `scheduled[]` |
| Observation / alert | `buildObservation` (`sales.saleableLots`, `buyerStanding`, `alerts`, `deadlines`), `observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`, `get_food_safety_status`, `get_elevator_matrix`, `get_market_standing`; `forcedWindowDeadline` (when bankrupt/imminent) |
| Recovery action | `manage_storage action:dry_batch`; `sample_lot`; `record_chain_audit`; wait out `withdrawalTicks`; `manage_livestock action:treat`; `pay_off_lien` + `release_lien`; `appeal_contract_default`; `repair_machine`; `clear_honey_residue`; `dispose_contaminated_eggs` |
| Buyer / disposal gate | `buyerStandingBlock`; `assertLotSaleable`; `bushelOnlyLotBlock`; `lotConsumptionBlock`; `sharedOutletLotBlock`; `lotFoodSafetyBlock`; `livestockSaleGate`; `processorDeliveryAcceptance`; `lienSaleGuard`/`fishLienSaleGuard`; `disposeRefusedLot`/`disposeContaminatedEggs` |
| Ledger / NAV settlement | `ledger.ts#postLedgerEntry` with `onceKey` for disposal/fines; `sellSpotLot` cash/crop_sales; `settle_elevator` ticket reconciliation; `computeNav`/`forcedLiquidationNav` |
| Exact source symbol(s) | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Evidence class | `source-verified` (no runtime probe) |

## Trigger reachability checks

- Wet corn 24% (>22% severe, corn profile) — reachable through `harvest_field` wet crop,
  `manage_storage`, and `sell_spot`/`settle_elevator` refusal (`ELEVATOR_REJECTED`).
- Heat/sprout/smoke/dry-bean refusal — reachable from harvest/storage state and read by
  `settledLotPriceCents`; emitted refusal code registration defect tracked as F1.
- Animal withdrawal/quarantine/clinical sickness — reachable through treatment and disease
  tools; `livestockSaleGate` covers live sale, auction and product sale.
- Buyer blacklist — reachable through forward-contract defaults in
  `src/farmbench/engine/marketing-contracts.ts` (writes
  `extendedSystems.marketSalePaths.blacklistedBuyers`); appeal is registered.
- Unit mismatch (ornamental bunch) — reachable via flower production; `bushelOnlyLotBlock`
  rejects it at `sell_spot` and `assertLotSaleable`.
- Lien / collateral — reachable via `pledge_collateral`; `release_lien` requires payoff.
- Custom work — `record_ancillary_income` requires completed, machine-bound harvest work
  evidence (`completedHarvestWorkEvidence`) and caps.
- Forced-liquidation execution — **not reachable**: no tool sells at
  `forcedLiquidationNav`; only scoring and `forcedWindowDeadline` observability exist (F5).

Outcome: **Pass** for the required reachable conditions; the forced-sale case is
**Partially functional / not implemented as a live outlet**.
