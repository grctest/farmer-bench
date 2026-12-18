# Gate 8 — Valued and refused correctly

**Required proof:** every sale and disposal outlet consumes the same persisted grade, hold, withdrawal and safety truth; a buyer sees the same state the agent sees; no outlet is weaker.

**Verdict: Fully functional** for the sampled lot and livestock outlets (source-verified), with one caveat: a colony residue flag can be cleared upstream by unbound evidence (F-01-05), so the truth every outlet consumes can itself be weakened before the outlet reads it.

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `sell_direct`, `settle_elevator`, `sell_product`, `send_to_processing`, donation/neighbour/feed/salvage/insurance/collateral outlets, `dispose_refused_lot` |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` · `#availableToolsForState` |
| Handler | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` · `#marketChannelsToolEntries` · `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` · `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` |
| Engine mutation | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#sharedOutletLotBlock`, `#lotGradeHoldQuarantineBlock` · `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` · `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Scheduler/Night caller | Night market/processing settlement reads the same gates (`src/farmbench/engine/market-system.ts`, `src/farmbench/engine/livestock-processing.ts`) |
| Persisted state | `InventoryLotState.grade`, `qualityGrade`, `lotHoldUntilTick`, `quarantined`, `residueTestResult`, `refusalReason`, `storageQuality` · `HerdState.treatments`, `disease`, `clinicalSick`, `quarantineUntilDay` · `ApiaryColony.chemicalResidueViolation` |
| Observation/alert | `#lotGradeHoldQuarantineBlock` returns code + enabling tool; `#livestockSaleGate` returns code + reason + enabling tool |
| Recovery action | disposal (`#disposeRefusedLot`, `#disposeContaminatedEggs`), drying, treatment, clearance |
| Buyer/disposal outlet | `src/farmbench/engine/food-safety.ts#SharedConsumptionOutlet` = `donation | neighbour_sale | feed_diversion | custom_slaughter | salvage | insurance | collateral`; `#sharedOutletLotBlock` applies the bushel-only check then `#lotConsumptionBlock` for each |
| Ledger/NAV settlement | outlets post through `src/farmbench/engine/ledger.ts#postLedgerEntry`; NAV prices lots and herds in `src/farmbench/engine/scoring.ts#collectRawSums` |
| Exact source symbol | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#sharedOutletLotBlock`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Evidence class | source-verified |

## Parity verified

- `effectiveGradeForLot` is the single grain grade gate and is called by spot (`src/farmbench/engine/markets.ts` line 865), market channels (`src/farmbench/tools/registry/market-channels.ts` line 187), limit/elevator settlement (`src/farmbench/engine/markets.ts` line 1037) and logistics (`src/farmbench/tools/registry/logistics.ts` line 1741). It reads only persisted lot fields; caller `grade`/`moisture` labels are never consulted.
- `lotGradeHoldQuarantineBlock` prefers the persisted floor-egg contamination share, then `lotHoldUntilTick`, then `quarantined`, then the unsound grade set, then `refusalReason` (`src/farmbench/engine/food-safety.ts` lines 590-625).
- `sharedOutletLotBlock` is the one gate for donation, neighbour sale, feed diversion, custom slaughter, salvage, insurance and collateral (`#SharedConsumptionOutlet`, lines 946-1002), so a held or condemned lot cannot be routed to a weaker outlet.
- Livestock head removal runs `livestockSaleGate` before pickup/inventory/cash: standstill, quarantine, material episode, withdrawal, dead stock, certificate and maturity are all checked before value moves (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`).

## Caveat

- **F-01-05 (Medium):** `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation` can set `chemicalResidueViolation:false` from a passing test on a pooled honey lot unrelated to the colony and older than the violation. The outlets then correctly consume a flag that was cleared by unbound evidence. The outlet parity itself is not at fault; the recovery authority is.
