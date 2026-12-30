# Gate 8 — Valued and refused correctly

**Verdict: Partially functional (source-verified).** Post-recovery grade/condition is priced from persisted state at every live outlet; `settledLotPriceCents` and `machineSaleQuoteCents` consume lot-carried truth, and caller grade/price labels are ignored and echoed. The one gap is that severe field spray contamination never reaches the refusal/price path (F1), so the residue residual is not valued.

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | `sell_spot` (E), `sell_direct`, `sell_product`, `settle_elevator`, `sell_machine`, `cull_livestock`, `send_to_processing`, `dispose_residue_failed_lot`; caller keys `grade`, `moisturePct`, `healthPct`, `priceCentsPerUnit` are attestation keys |
| Registration/availability predicate | As gate 1; `sell_spot` is evening-only; `sell_product` stays available for processed/apiary/product lots |
| Handler | `registry/markets.ts` (`sell_product`), `markets-tool-sell-spot.ts`, `market-channels.ts` (`sell_direct`), `logistics.ts` (`settle_elevator`), `machinery.ts` (`sell_machine`), `animal-care.ts` (`cull_livestock`) |
| Engine mutation | Sale handlers call `settledLotPriceCents` with `grade: effectiveGradeForLot(lot)` and lot-carried quality; no caller grade is passed; refusal paths return state unchanged |
| Scheduler/Night caller | Night ages grades (`grainGradeAfterStorageDays`), applies co-storage risk and wet clocks; `effectiveGradeForLot` reads those persisted stamps |
| Persisted state | Lot `grade`, `moisturePct`, `bruisePct`, `chillingPct`, `germinationPct`, `donRiskPct`, `refusalReason`, `residueTestResult`, `valueCents`; machine `condition`, `engineHours`, `fullConditionValueCents`; herd `treatments`, `clinicalSick`, `procedureMultiplier` |
| Observation/alert | `get_nav_breakdown`; sale refusal payloads; `get_food_safety_status`; `get_machinery_status` quote |
| Recovery action | Post-recovery asset is repriced from persisted state at the next read; a recovery never rewrites the grade to a full-price label |
| Buyer/disposal gate | `livestockSaleGate` (all livestock outlets), `finishedGoodSaleBlock`, `lotGradeHoldQuarantineBlock`, `sprayResidueRefusal` (uncalled), `refusedLotDisposal`, `lienSaleGuard`, `machineSaleQuoteCents` |
| Ledger/NAV settlement | `settledLotPriceCents` returns the payable per unit; `buildSettlementTicket`/settlement posts cash once; `computeNav` revalues the post-recovery asset; `forcedLiquidationNav` applies the published forced haircuts (`inventory 0.85`, `machinery 0.75`, `livestock 0.85`, `environmentalQuality 0`) |
| Exact source symbol(s) | `market-sale-paths.ts#settledLotPriceCents`, `#gradeDiscountFromPriceCents`, `#qualityAdjustedPriceCents`; `grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`; `drying.ts#effectiveGradeForLot`; `machinery.ts#machineSaleQuoteCents`; `food-safety.ts#finishedGoodSaleBlock`, `#lotGradeHoldQuarantineBlock`; `scoring.ts#forcedLiquidationNav` |
| Evidence class | `source-verified` |

## Pricing / refusal checks

| Asset state | Priced by | Discount | No premium relabel? |
|---|---|---|---|
| Wet grain dried to target | `effectiveGradeForLot` -> `settledLotPriceCents` | `gradeDiscountFromPriceCents` uses the post-dry persisted grade; `high moisture` only upgrades to `US No. 2` (or `US No. 1` when a safe max is known) | yes |
| Failed residue test | `finishedGoodSaleBlock`/`lotGradeHoldQuarantineBlock` | refused, no sale; disposal only | yes |
| Failed then passed retest | `residueTestResult` replaced; sale allowed only after withdrawal cleared | updated persisted result, one retest cap | yes |
| Repaired machine | `machineSaleQuoteCents` (condition × hours/age haircut) | residual condition loss retained; no full reset | yes |
| Treated herd in withdrawal | `livestockSaleGate` | refused (`WITHDRAWAL_BLOCKED` / `CLINICAL_SICK`) across every outlet | yes |
| Partially culled herd | `removeHeadAndValue` | proportional write-down, no mint | yes |
| Contaminated field lot | **not priced** | gap: `sprayResidueRefusal` has no caller | **no (F1)** |

## Anti-laundering checks (source)

- Caller attestation keys are listed in `CALLER_ATTESTATION_ARG_KEYS`; `validateToolArgs` returns them as `ignoredArgs`; handlers use lot/herd/machine state instead (`settledLotPriceCents` inputs are assembled by handlers from state).
- Processing a refused/held/pledged lot is refused before mutation in `value-added-processing.ts#processLot` (`lotGradeHoldQuarantineBlock` and residue check) and `residueTestResult` is copied onto the finished good rather than cleared.
- A weaker outlet (direct sale, spot, bulk) runs through the same `settledLotPriceCents` refusal and `livestockSaleGate`; no weaker outlet clears a gate.
- `machineSaleQuoteCents` and `sell_machine` check liens, bound works orders and herd references before pricing/selling.
- `forcedLiquidationNav` uses fixed published haircuts; `environmentalQuality` (including the residue bucket) is not saleable and is haircut to 0.

## Gaps

- **F1:** field spray contamination is not valued or refused at any sale outlet.
- **F2:** a treated herd can be sold at normal price once withdrawal clears even though the treatment course cost no cash (only the withdrawal delay priced the episode).
