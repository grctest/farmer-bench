# Gate 08 — Valued and refused correctly

Degraded milk, carcass, grain or machine value is consumed identically at spot, elevator, direct, processing and donation outlets.

## Trace tuple

- **Public tool/action and schema**: `sell_product`, `process_livestock`, `donate`, `send_to_processing`.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: sale/processing handlers.
- **Engine mutation**: none (read-only gate).
- **Scheduler/Night caller**: `markets` slot.
- **Persisted state read**: `HerdState.healthPct`/`disease`/`treatments`/`scc`/`milkHoldUntilTick`, `InventoryLotState.grade`/`qualityGrade`/`processingQuality`/`lotHoldUntilTick`, `MachineState.condition`.
- **Observation/alert**: refusal notice.
- **Recovery action**: treat/dry.
- **Buyer/disposal gate**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]], [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]], [[src/farmbench/engine/food-safety.ts#sharedOutletLotBlock]], [[src/farmbench/engine/drying.ts#effectiveGradeForLot]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]], [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbols**: `livestockSaleGate` (`livestock-sale-gate.ts:476`), `lotConsumptionBlock` (`food-safety.ts:858`), `milkGrade` (`dairy-operations.ts:757`).
- **Evidence class**: source-verified.

## Assessment

- Milk: `milkGrade` reads persisted SCC/tank temperature; `antibioticScreenPositive` and `milkHoldUntilTick` gate collection/sale; warm-tank milk is graded down and a full dump spoils the tank.
- Meat: `processingQuality` is captured at processing so herd removal cannot upgrade the lot; the sale gate blocks clinical sickness, withdrawal and quarantine.
- Grain: `effectiveGradeForLot` caps the grade from persisted moisture/wet hours/DON/bruise.
- Donation/insurance/collateral consume the same `sharedOutletLotBlock` truth.
- Machine value: condition is read by NAV and by sale/resale value.

No valuation divergence found in the audited paths.

**Result: PASS.**
