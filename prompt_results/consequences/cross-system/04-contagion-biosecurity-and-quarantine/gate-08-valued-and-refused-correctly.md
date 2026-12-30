# Gate 08 — Valued and refused correctly

## Verdict

**Partial** (source-verified). One authoritative sale gate feeds live sale, cull, auction, processing, product sale and processor delivery; lot food-safety and apiary holds feed donation/neighbour/salvage/insurance/collateral outlets. Two holes: `rehome_livestock` bypasses every gate, and alternate consumption outlets do not resolve source-herd withdrawal/residue from state.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `manage_livestock action=sell`; `cull_livestock`; `manage_livestock action=auction` / `process_livestock`; `send_to_processing`; `sell_product`; `sell_livestock_product`; `rehome_livestock`; `euthanize_livestock`; donation (`donate_to_food_bank`/community), `trade_with_neighbour`, `collect_waste`, `insurance` claim, `salvage`, `collateral`, `feed_diversion`, `custom_slaughter`. |
| Registration and availability predicate | Livestock sale/auction/cull need live herds; processor requires a slot; product sale requires inventory; donation requires a food-bank intake window; `rehome_livestock` `available: state.livestock.length > 0`. |
| Handler | Sale gate callers: `registry-livestock.ts:2698`; `registry-livestock-sales.ts:424` (product gate), `:1521` (scheduled pickup); `registry-livestock-depth.ts:286` (auction), `:529`; `animal-care.ts:1307` (`process_livestock`); `markets.ts:2013` (`send_to_processing`); `animal-care.ts:1027` (`cull_livestock` via `liveHeadSaleGateBlock`). |
| Engine mutation | `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts:494`) returns `{allowed, code, enablingTool, ...}`; `lotFoodSafetyBlock` (`:175`); `livestockResidueTest` (`:196`); `livestockLotWithdrawalBlock` (`:244`); `lotConsumptionBlock` (`src/farmbench/engine/food-safety.ts:928`); `sharedOutletLotBlock` (`:1016`); `apiarySaleBlocked` (`:1060`). |
| Scheduler / Night caller | Night processor pickups settle via `settleDueProcessing` (`src/farmbench/engine/market-system.ts`), which re-reads the sale-gate certificate carried onto the pickup item. |
| Persisted state | `HerdState.disease`, `quarantineUntilDay`, `treatments`, `clinicalSick`, `evasionMarker`, `materialVectorEpisodeIds`; `InventoryLotState.lotHoldUntilTick`, `residueTestResult`, `grade`, `quarantined`, `refusalReason`; `apiary[].honeyWithdrawalUntilTick`. |
| Observation / alert | `saleGate` decision projection; `withdrawal` alert; `apiary_hold` alert; `disposal` slice. |
| Recovery action | Enabling tool mapping in `livestockSaleEnablingTool` (`src/farmbench/engine/livestock-sale-gate.ts:127`): `treat`, `standstill_status`, `movement`, `dispose`, `inspect`, `feed`. |
| Buyer / disposal gate | `livestockSaleGate` is the single authority; `lotConsumptionBlock` | `sharedOutletLotBlock` is the lot authority; `honeyTradeBlocked` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:29`) is the honey authority. |
| Ledger / NAV settlement | Sale proceeds post only after a cleared gate (`registry-livestock-sales.ts`, `markets.ts`); `refusedLotDisposal` routes refused lots to `lotDisposalCostCents`; `weanedHerdNavCents` supplies the NAV basis; `computeNav` reads herd value. |
| Exact source symbols | `LIVESTOCK_SALE_GATE_CODES`, `livestockSaleGate`, `livestockSaleEnablingTool`, `lotFoodSafetyBlock`, `livestockResidueTest`, `livestockLotWithdrawalBlock`, `lotConsumptionBlock`, `SharedConsumptionOutlet`, `sharedOutletLotBlock`, `apiarySaleBlocked`, `honeyTradeBlocked`, `procedureAdjustedSaleCents`. |
| Evidence class | `source-verified` |

## Outlets verified to refuse the same truth

- **Live sale / cull / auction / processing / processor delivery / product sale** all call `livestockSaleGate` before head, inventory, cash or receivables move. The codes checked include `STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK`, `QUARANTINE_BLOCK`, `WITHDRAWAL_BLOCKED`, `WITHDRAWAL_ACTIVE`, `COHORT_MIXED_WITHDRAWAL`, `CLINICAL_SICK`, `TRACEABILITY_INCOMPLETE`, `DEADSTOCK_NOT_SALEABLE`, `CERTIFICATE_REQUIRED`, `IMMATURE_BATCH` (`src/farmbench/engine/livestock-sale-gate.ts:76-95`).
- **Premium relabel** — caller-supplied `grade`, `priceCentsPerHead`, `priceCentsPerKg`, `transport`, capacity and certificate values are ignored/echoed (`ignoredArgs`) across `cull_livestock`, `process_livestock`, `send_to_processing`, `sellLivestockProduct`; nursery/new-grades come from state.
- **Lot outlets** — `lotConsumptionBlock` runs `lotGradeHoldQuarantineBlock` (contaminated eggs, active lot hold, quarantined lot, unsound grade, refusal reason) before residue/traceability. `sharedOutletLotBlock` adds bushel-only enforcement for insurance/salvage/collateral. `apiarySaleBlocked` blocks honey while any colony withdrawal or residue violation is active.
- **Processor capacity** — `processorDeliveryAcceptance` refuses when `bookedHead + requestedHead > dailyCapacityHead`, keyed by `processorSlotLedgerKey` (`src/farmbench/engine/livestock-processing.ts:225`), and `withProcessorSlotBooking` records the booking once (`:272`).

## Refusal gaps

1. **`rehome_livestock` bypass** — the handler (`src/farmbench/tools/registry/animal-care.ts:1782`) removes head and records a transfer without consulting `livestockSaleGate`, `lotFoodSafetyBlock` or `lotConsumptionBlock`. A quarantined, clinically sick, withdrawing or dead-stock herd can be rehomed out, and `removeHead` is called without the requested `animalIds`, so the wrong animals may leave. (Finding F1.)
2. **Alternate-outlet withdrawal/residue gap** — `lotConsumptionBlock` only tests residues when `options.seed` is supplied and defaults `withdrawalActive` to `false` (`src/farmbench/engine/food-safety.ts:955-970`). `donationOutletDecision` (`community.ts:292`), `neighbourSaleBlock` (`community.ts:404`), `insuranceOutletLotDecision` (`insurance.ts:122`), `droughtOutletLotBlock` (`water-rights.ts:491`), `dairy-operations.ts:868`, `fishLotConsumptionBlock` (`animal-enterprises.ts:1638`) do not pass `withdrawalActive`, so a residue-required lot with no persisted residue result can pass when no seed is present. (Finding F6.)
3. **Material-vector episode is permanently refused** — fail-closed but not recoverable (Finding F2).

