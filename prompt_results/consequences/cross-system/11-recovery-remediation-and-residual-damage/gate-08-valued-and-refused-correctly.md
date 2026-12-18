# Gate 8 - Valued and refused correctly

**Verdict: PARTIAL**

**Evidence class: source-verified.**

Re-sale and collateral consume the post-recovery grade/condition and the residual damage, and caller-supplied grades or prices are discarded. One transformation (value-added processing) does relabel a residue-failed lot into a clean finished good, so the refusal does not follow the lot through every path.

## Trace tuple

| Path | Valuation authority | Refusal authority | Caller values discarded? | Residual discount applied? | Source symbol | Evidence |
|---|---|---|---|---|---|---|
| Grain spot / elevator | `settledLotPriceCents`: payable = min(settled value, grade-adjusted quote) | `cropQualityRefusal`; `saleRefusalFor`; `refusalReason` | `CALLER_ATTESTATION_ARG_KEYS` via `validateToolArgs`; `ignoredArgs` at the handler | Grade table `CANONICAL_GRADE_DISCOUNTS`; persisted refusal caps grade at `sample` | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#gradeDiscountFromPriceCents` | source-verified |
| Elevator ticket | `buildSettlementTicket` + cash reconciliation | `SETTLEMENT_RECONCILIATION_FAILED` fails closed | caller price/basis/premium echoed in `ignoredArgs` | Grade haircut line printed from the raw quote | `src/farmbench/tools/registry/logistics.ts` `settle_elevator` | source-verified |
| Machine sale / auction | `machineSaleQuoteCents` = `realisticResaleValueCents` | lien guard; lease bars auction | no caller price | Condition × hours/age × 0.75 haircut | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` | source-verified |
| Livestock sale / cull / processing | `livestockSaleGate` NAV basis, procedure multiplier | Clinical, standstill, quarantine, withdrawal, deadstock, certificate, maturity | herd/animal ids validated against state | Welfare and procedure multipliers | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Alternate outlets | shared lot gate | `sharedOutletLotBlock` for donation, neighbour, feed, slaughter, salvage, insurance, collateral | `LOT_OUTLET_OVERRIDE_KEYS` echoed | Persisted grade/hold/quarantine/residue | `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` | source-verified |
| Honey | apiary standing gate | `apiarySaleBlocked` | caller honey grade may only lower | Residue flag and withdrawal hold | `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` | source-verified |
| Dairy milk | `milkOutletBlock` grade/SCC/temp once | same block at processor and alternates | grade and hold keys ignored | Dump share and SCC discount | `src/farmbench/engine/dairy-operations.ts#milkOutletBlock` | source-verified |
| Drought | `droughtOutletLotBlock` | same | override keys echoed | Up to half dock | `src/farmbench/engine/water-rights.ts#droughtOutletLotBlock` | source-verified |
| Value-added finished good | register price | `finishedGoodSaleGate`: spoilage, expiry, traceability, inherited withdrawal | caller price ignored | **does not inherit source residue result** | `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` (H-02) | source-verified |

## Verdict detail

- No premium relabel was found on the sale paths: an unknown or `_downgraded` grade falls to `DEFAULT_GRADE_DISCOUNT`, and `worstGrade` resolves stacked grades to the deepest haircut (`src/farmbench/engine/grade-discounts.ts#worstGrade`).
- A refused lot pays zero at every outlet and is routed to a once-keyed disposal (`refusedLotDisposal`, `disposeRefusedLot`), so a weaker outlet cannot pay for it.
- The exception is processing: a raw lot carrying a failed residue result can be consumed by `processValueAddedBatch` and its output sold. The source failure is neither copied to the output nor probed by `finishedGoodSaleGate`. That is a refusal bypass, not a valuation bug.
