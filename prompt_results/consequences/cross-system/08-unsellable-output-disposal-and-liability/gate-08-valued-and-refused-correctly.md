# Gate 8 — Valued and refused correctly

Evidence class: **source-verified** (source-derived; no runtime probe run).

## Verdict

**Partial.** The shared consumption gate is reused across cash sale, donation, neighbour sale, insurance, collateral and processing paths, and its block is honoured before cash or head removal. Two parity gaps remain: the donation/neighbour path omits the herd withdrawal probe, and the feed-diversion/custom-slaughter/salvage outlets have no live tool gate.

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / action | `sell_spot`, `settle_elevator`, `sell_direct`, `sell_product`, `sell_bulk_lot`, `donate`, `trade_with_neighbour`, `sell_forage`, `send_to_processing`, `process_livestock`, `cull_livestock`, `claim_non_crop_loss`, `claim_prevented_planting` |
| Engine mutation | `lotConsumptionBlock`, `lotGradeHoldQuarantineBlock`, `sharedOutletLotBlock`, `neighbourSaleBlock`, `donationOutletDecision`, `livestockSaleGate`, `lotFoodSafetyBlock`, `finishedGoodSaleBlock`, `gradedLotSaleGate` |
| Scheduler / Night caller | n/a (sale-side gate) |
| Persisted state | lot grade/hold/quarantine/refusal/residue/origin; herd treatments/quarantine/clinicalSick; apiary withdrawal; `programsState.funds` claim keys |
| Observation / alert | Refusal code + `enablingTool`; `get_food_safety_status` |
| Recovery action | Each refusal names a tool |
| Buyer / disposal gate | `disposeRefusedLot` / `disposeContaminatedEggs` is the only exit at a refused outlet |
| Ledger / NAV settlement | Refused lot: no cash posting; `computeNav` haircut; sale branch posts only after gate passes |
| Exact symbol | `food-safety.ts#SharedConsumptionOutlet`, `#sharedOutletLotBlock`, `#lotConsumptionBlock`, `#lotGradeHoldQuarantineBlock`; `livestock-sale-gate.ts#livestockSaleGate`, `#lotFoodSafetyBlock`, `#livestockLotWithdrawalBlock`; `community.ts#neighbourSaleBlock`, `#donationOutletDecision`, `#counterpartyKindForNeighbour` |

## Outlet parity matrix (source-verified)

| Outlet | Gadget | Refusal | Notes |
|---|---|---|---|
| Cash crop sale (`sell_spot`, `sell_direct`, `sell_bulk_lot`) | `lotConsumptionBlock` | Yes | `sell_direct` passes `requireTraceability: false` for non-graded crop lots (matches cash chain-audit path) |
| Livestock product sale (`sell_product`) | `gradedLotSaleGate`, `finishedGoodSaleGate`, `residueTestAcrossLots`, `apiarySaleBlocked` | Yes | withdrawal probe via `lotWithdrawalProbe` |
| Live animal / cull / processing | `livestockSaleGate` | Yes | clinical sick, quarantine, withdrawal, deadstock, certificate, immature, working-animal |
| Processing delivery | `processorDeliveryAcceptance` + `processorCapacityGate` (`slotPlan`/`processorBookedHead`) | Yes | capacity checked before random draw |
| Donation | `donationOutletDecision` / `lotConsumptionBlock` / `neighbourSaleBlock` | Yes | `enforceBushelOnly: true`; blocks flowers only via `bushelOnlyLotBlock` |
| Neighbour sale | `neighbourSaleBlock` → `sharedOutletLotBlock('neighbour_sale')` | Yes | `requireTraceability = residueTestRequired(lot.productId)` |
| Insurance (lot) | `sharedOutletLotBlock(..., 'insurance')` | Yes | in `insurance.ts:122` |
| Collateral (lot) | `sharedOutletLotBlock(..., 'collateral')` | Yes | via `fuelLotOutletGate` (`lender.ts:219`) |
| Feed diversion / custom slaughter / salvage | `SharedConsumptionOutlet` type | **No live gate** | Only `water-rights.ts#resolveDroughtOutlets` (advisory dry-run) and `dairy-operations.ts` milk outlet enum |

## Gaps

1. **Herd withdrawal probe omitted at donation/neighbour sale.** `donationOutletDecision`, `donation` handler and `neighbourSaleBlock` (with a resolved lot) call `lotConsumptionBlock`/`sharedOutletLotBlock` without `withdrawalActive`. When no `residueTestResult` is persisted on the lot, the seeded branch uses `withdrawalActive ?? false`, so an animal-product lot from a herd inside a treatment withdrawal window can pass the shared gate and be donated or neighbour-sold. Cash sale, in contrast, resolves `lotWithdrawalProbe` per lot.
2. **Feed-diversion / custom-slaughter / salvage have no live outlet.** `sharedOutletLotBlock` supports them, but no public tool routes a refused lot through them. The coverage claim that "rejected output routed to salvage/feed/custom slaughter hits the same safety gate" is only a helper capability, not an implemented path.
3. **`neighbour_sale` traceability is conditional** (`residueTestRequired`), which mirrors the cash path; a non-residue-tested crop lot with no origin can be neighbour-sold while `donation` requires traceability. This is intentional per the source comment but is a parity difference worth noting.

## Gate outcome

**Partial** — refusal parity is strong for the core outlets, but withdrawal parity and the three secondary outlets are incomplete.

