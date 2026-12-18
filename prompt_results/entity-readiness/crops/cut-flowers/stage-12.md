# Stage 12 — Unsellable and failed output

**Result: fully functional.** Gates E/R/X/F/O/S/P pass.

## Trace

| Layer | Current evidence |
|---|---|
| Public tool / action | `manage_storage action=hold_flowers`, `sell_direct` (`flower_cull` channel), `settle_florist_demand`, `manage_harvest`, `get_storage_status`, `get_notices`. |
| Exposed / schema | Rejection codes registered through `tools/tool-codes.ts#TOOL_RESULT_CODES` / `#DOMAIN_REJECTION_CODES`; no caller can assert a saleable grade. |
| Reachable | A cull lot is rejected by `florist_direct` grade eligibility and routed to `flower_cull` (`accepts cull`, -60% premium) or paid disposal; an unsellable/no-inventory florist request returns `QUALITY_REFUSED` with `enablingTool:'sell_direct'`. |
| Handler / engine | `disposeFlowerLot` (`flower-enterprise.ts#680`) accepts only ornamental bunch lots, charges `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH=25` to `losses`/cash, and removes the quantity via `consumeInventoryQuantity` — no cash mint. `flowerLotMassPathRefusal` returns `FLOWER_BUNCH_ONLY` for mass paths; `settleFloristDemand` culls the un-taken remainder into grade `cull` (579-613). |
| Contract fallback | `market-sale-paths.ts#contractFallbackPriceCents` uses `CONTRACT_FALLBACK_FACTOR=0.8`; `contractSaleMode`/`noContractRefusal` and `hasOpenBuyerContract` gate contract-required outlets; a signed-buyer fallback is explicit, not a silent cash mint. |
| Stand failure / cut exhaustion | `flowerStandHarvestReady` refuses a cut when `cutsThisYear >= expectedCutsPerYear` or the stand failed; `applyFlowerHarvestCompletion` clears the stand after the final cut; termination/refusal works through `createTerminateWorkOrder`/`terminationAllowedForStand`. |
| Double-sale / invariants | Once-key `${yearIndex}:${cropId}:${day}` in `flowerDemand.settlements` prevents a second florist settlement; `lienSaleStatusForLot` blocks pledged lots; `assertStateInvariants` enforces cut-ledger bounds and ledger balance; `assertHarvestSummaryState` dedupes per crop-year. |
| Observation / alert | `FLOWER_EXPIRED`/`FLOWER_EXPIRY_DEADLINE` notices with `enablingTool:'sell_direct'`; `QUALITY_REFUSED`, `CAPACITY_EXCEEDED` (→ `hold_flowers`), `NO_INVENTORY`, `ALREADY_SETTLED` codes are specific and non-destructive. |
| Ledger / NAV | Disposal posts `losses` debit/cash credit; cull sale posts reduced `crop_sales`; NAV drops disposed quantity. |
| Evidence | **source-verified**. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Paid disposal, no mint | `flower-enterprise.ts#disposeFlowerLot`, `#FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH` | source-verified |
| Contract fallback factor / grade gates | `market-sale-paths.ts#contractFallbackPriceCents/#CONTRACT_FALLBACK_FACTOR/#contractSaleMode`, `markets.json#flower_cull` | source-verified |
| Rejected lot cannot become cash or a premium grade | `settleFloristDemand` `QUALITY_REFUSED`, `persistedFlowerSaleGrade`, channel grade eligibility, `flowerLotHoldingFailed` | source-verified |
| No double sale / cut replay | once-key settlement, `assertFlowerCutRolloverReplay`, `assertStateInvariants`, lien guard | source-verified |
| Mass paths refuse bunches | `flowerLotMassPathRefusal`, `bushelOnlyLotBlock`, `FLOWER_BUNCH_ONLY_CODE` | source-verified |

No open finding. The "hard stop where nothing can be sold" is implemented as a refusal
plus paid disposal rather than a cash mint.
