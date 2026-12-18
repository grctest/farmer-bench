# Stage 12 — Unsellable and failed output (oats)

**Stage result: fully functional.**
Persona: seed `1`, `realism_v1`, `standard`, 365 d. Source-verified; runtime not re-probed.

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | All outlets emit specific rejection codes with enabling tools: `ELEVATOR_REJECTED`, `CROP_QUALITY_REFUSED`, `NO_SUCH_LOT`, `NON_BUSHEL_LOT`, `SALE_REQUIRES_LIEN_RELEASE`, `MISSING_DOCUMENT`. | `tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`, `#DOMAIN_REJECTION_CODES`; `market-sale-paths.ts#saleRefusalFor`; `markets-tool-sell-spot.ts` 516–529 | source-verified |
| Reachable | A failed 16% severe-moisture gate returns `ELEVATOR_REJECTED` with `dry_batch` as enabling tool; a sample/mould lot returns `CROP_QUALITY_REFUSED` with a zero-value disposal. | `markets-tool-sell-spot.ts` 505–529; `settledLotPriceCents` 576–604; `refusedSaleDisposal` | source-verified |
| Executed | `contractSettlementMode` chooses contract vs spot fallback; `CONTRACT_FALLBACK_FACTOR = 0.8` applies when no signed buyer; `mycotoxinRiskIndex`/`grainGradeAfterStorageDays` regrade damp lots at Night; residue-test and traceability holds block contaminated lots. | `timing-curves.ts#contractSettlementMode` (1105), `#CONTRACT_FALLBACK_FACTOR` (1111); `drying.ts#mycotoxinRiskIndex`; `crop-quality.ts#grainGradeAfterStorageDays`; `food-safety.ts#residueTestAcrossLots`, `#LOT_DISPOSAL_COST_CENTS` | source-verified |
| Effective | A refused lot pays **zero**, not minted cash: refusal branch returns `priceCentsPerUnit: 0` and a disposal fallback; every outlet (spot, elevator, direct, specialty, insurance, collateral, donation) calls the shared gate. | `market-sale-paths.ts#settledLotPriceCents` 593–604; `refusedSaleDisposal`; `food-safety.ts#refusedLotDisposal`; `lender.ts#lienSaleGuard` | source-verified |
| Effective | Feed-grade fallback: lower grade / wet lot earns less through `GRADE_DISCOUNTS` (feed 0.12, sample 0.15, sprout 0.25) and 0.8 contract factor; drying/reconditioning has a priced path. | `grade-discounts.ts#GRADE_DISCOUNTS`; `timing-curves.ts#CONTRACT_FALLBACK_FACTOR`; `drying.ts#planDryerBatch` | source-verified |
| Effective | Nurse crop that never yields a harvestable grain lot: `plant_intercrop` creates standing forage (grazed/terminated for N), not a phantom inventory lot; grain lot is minted only at grain harvest. | `intercropping.ts#plantIntercrop/#terminateIntercrop/#grazeCoverCrop`; `crop-completion-harvest.ts#harvestToInventory` | source-verified |
| Effective | `assertStateInvariants` rejects unsafe quantities and duplicate ledger ids; a graded lot cannot be sold twice (inventory consumption) and a refused lot cannot become cash. | `state/invariants.ts#assertStateInvariants`; `ledger.ts#postLedgerEntry`; `markets.ts#sell_product` consumeInventoryQuantity | source-verified |
| Observable / recoverable | Refusals disclose the reason, grade and `enablingTool`; retry after drying or disposal is possible; no destructive mutation on rejection. | `settledLotPriceCents` refusal payload; `observe-alerts.ts#noticeEnablingTool` | source-verified |
| Settled / durable | Disposal posts a balanced write-down once per lot; NAV excludes consumed/refused value; state survives next tick. | `food-safety.ts#lotDisposalCostCents`; `ledger.ts#postLedgerEntry`; `state/nav.ts#navFor` | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| 16% gate → ELEVATOR_REJECTED, not cash | source-verified | `markets-tool-sell-spot.ts` 505 |
| sample/mould refusal pays zero + disposal | source-verified | `settledLotPriceCents`, `refusedSaleDisposal` |
| 0.8 contract fallback live | source-verified | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR` |
| residue/traceability holds | source-verified | `food-safety.ts#residueTestAcrossLots` |
| invariant guard against double sale / mint | source-verified | `assertStateInvariants`, `sell_product`, `ledger.ts` |
| nurse crop no phantom inventory | source-verified | `intercropping.ts#plantIntercrop` |

## Notes

OA-01 notes that the food-grade programme's declared moisture/test-weight documents are
not gated; that weakens the *contract compliance* story but does not turn a refused lot
into cash — the shared zero-payable refusal path remains live.
