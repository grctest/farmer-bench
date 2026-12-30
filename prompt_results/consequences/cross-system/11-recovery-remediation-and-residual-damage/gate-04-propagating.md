# Gate 4 — Propagating

**Verdict: Functional for state coupling; partially functional for sale-side propagation (source-verified).** Recovery and residual damage reach sibling lots, cohorts, machines, fields, buyers and NAV through real callers. The one break is that field spray contamination does not propagate into any sale price or refusal because `sprayResidueRefusal` is not called (F1).

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | As gate 1; propagation is observed through `get_observation`, `get_food_safety_status`, `get_machinery_status`, `manage_sprayer status`, `get_nav_breakdown`, `get_work_order_resume`, `get_waste_status` |
| Registration/availability predicate | As gate 1 |
| Handler | As gate 1 |
| Engine mutation | Shared authorities: `recordTreatment`, `cleanSprayer`, `repairMachine`, `dryGrainLot`, `removeHeadAndValue`, `removeBlock`, `chooseDisposalMethod`, `environmentalQualityBreakdown` |
| Scheduler/Night caller | `livestock-tick` (SCC/withdrawal), `machinery-system` (pause/resume), `waste-system` (inspection), `market-system` (co-storage risk), `scheduler` (carry-over) |
| Persisted state | Shared fields: `herd.treatments`, `herd.scc`, `inventory[].origin/sourceHerdId`, `machinery.machines[]`, `fields[].fieldHistory`, `extendedSystems.sprayerHygiene`, `programsState`, `ledger` |
| Observation/alert | Withdrawal alert and `CLINICAL_SICK` enabler; machine breakdown alert; dead-stock alert; `get_nav_breakdown` environmentalQuality block; `sprayerHygieneAlerts` (machine residue, not field) |
| Recovery action | Recovery on one entity updates shared state read by the others: treating a herd changes SCC and product-lot withdrawal; repairing one machine changes paused-order resumption; cleaning one sprayer recomputes field contamination from other machines |
| Buyer/disposal gate | `livestockSaleGate` (all livestock outlets), `livestockLotWithdrawalBlock` (products), `settledLotPriceCents` (grain), `machineSaleQuoteCents` (machines), `refusedLotDisposal` (disposal) |
| Ledger/NAV settlement | One ledger; `computeNav` folds machines/structures/inventory/livestock/herds/perennial + `environmentalQualityBreakdown`; `repairNetNavCents` and `stateHash` tie them |
| Exact source symbol(s) | `food-safety.ts#matchingResidueHerds`, `#lotSourceHerdIds`, `#lotWithdrawalClock`; `livestock-sale-gate.ts#livestockLotWithdrawalBlock`; `sprayer-hygiene.ts#contaminationFactor`; `crop-operations.ts#applySprayWorkOrder`; `machinery.ts#pausedWorkOrderIdsForMachine`; `carry-over.ts#autoResumeDecision`; `scoring.ts#computeNav`, `#environmentalQualityBreakdown` |
| Evidence class | `source-verified` |

## Propagation map

| Recovery / damage | Spread target | Real caller | Verdict |
|---|---|---|---|
| Herd treatment → withdrawal | Sibling product lots (milk/eggs/meat) via `lotSourceHerdIds`; herd SCC; sale gate | `residueTestAcrossLots`, `matchingWithdrawalActive`, `livestockLotWithdrawalBlock` | Propagates |
| Herd treatment → clinical-sick | Every live/animal outlet | `livestockSaleGate` (`CLINICAL_SICK`) | Propagates |
| Sprayer contamination | Field efficacy on subsequent sprays; other machine's per-machine debit | `sprayEfficacyMultiplier`, `cleanSprayer` | Propagates to efficacy; **not** to sale (F1) |
| Machine repair downtime | Paused work orders; field harvest window; machine resale | `repairResumeWorkOrderIds`, `autoResumeDecision`, `machineSaleQuoteCents` | Propagates |
| Wet grain drying | Co-storage mycotoxin risk; bin moisture/grade; sale price | `applyCoStoredRiskIndexesNight`, `effectiveGradeForLot`, `settledLotPriceCents` | Propagates |
| Cull / block removal | Sibling cohort/batch re-apportionment; ledger carrying value; successor block yield | `apportionHead`, `removeHeadAndValue`, `perennialBlockFactor` | Propagates |
| Dead stock | Herd health, waste liability, neighbour standing, sale refusal | `deadStockDisposalGate`, `staleDisposalClock`, `livestockSaleGate` | Propagates |
| Residue test | Lot hold, all outlets, processing intake, NAV residue bucket | `finishedGoodSaleBlock`, `lotGradeHoldQuarantineBlock`, `environmentalQualityBreakdown` | Propagates |

## Gap

- **F1:** field contamination reaches only `sprayEfficacyMultiplier` and the status readout. No sale gate or lot-hold path consumes it, so the residual field debit is not priced at re-sale.
- **F3:** per-machine fallback can attribute a sibling machine's field debit to a cleaned machine in `contaminationFactor`.
