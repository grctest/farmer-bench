# Gate 04 — Propagating

Degradation reaches dryer, cooler, ration, buyer, elevator, donation and neighbour through real ids.

## Trace tuple

- **Public tool/action and schema**: sale, feed, donation, processing.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: downstream consumers.
- **Engine mutation**: target state (ration, buyer price, donation).
- **Scheduler/Night caller**: `markets`, `livestock`.
- **Persisted carrier → live reader**: `InventoryLotState.grade`/`qualityGrade`/`storageQuality`/`sourceHerdId`/`origin` → [[src/farmbench/engine/drying.ts#effectiveGradeForLot]], [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]], [[src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade]]; `HerdState.tankTempC`/`pickupMisses`/`scc` → [[src/farmbench/engine/dairy-operations.ts#milkGrade]]; `foragePriceFactor` → ration pricing.
- **Observation/alert**: buyer refusal/discount notice.
- **Recovery action**: dry/cool.
- **Buyer/disposal gate**: `effectiveGradeForLot`, `sharedOutletLotBlock`, [[src/farmbench/engine/elevator.ts#elevatorSettlementTicketId]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]].
- **Exact source symbols**: `lotConsumptionBlock` (`food-safety.ts:858`), `bushelOnlyLotBlock` (`market-sale-paths.ts`).
- **Evidence class**: source-verified.

## Assessment

Degraded lot truth is read at the dryer (moisture/grade), elevator ticket (settlement id from persisted grade), processor (milk grade/SCC), ration (forage price factor), donation/food bank (unsound grade and hold) and neighbour sale. Head/lot ids follow splits through `processedFromLotId`/`origin`.

No missing carrier/reader was found in the audited products. The pre-sale readout divergence (F1) is an observation-vs-gate mismatch, not a missing propagation.

**Result: PASS.**
