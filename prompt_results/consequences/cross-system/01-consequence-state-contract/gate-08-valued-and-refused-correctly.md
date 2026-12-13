# Gate 08 — Valued and refused correctly

Every sale and disposal outlet consumes the same persisted grade, hold, withdrawal and safety truth.

## Trace tuple

- **Public tool/action and schema**: `sell_product`, spot/elevator/direct/specialty/processing, `donate`, insurance/collateral/feed/salvage outlets.
- **Registration / availability**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler / engine mutation**: sale handlers read lot/herd truth; they do not accept caller grade/moisture/health/price (`CALLER_ATTESTATION_ARG_KEYS`).
- **Scheduler/Night caller**: `markets` slot; limit-order fills.
- **Persisted state read**: `InventoryLotState.grade`/`qualityGrade`/`lotHoldUntilTick`/`residueTestResult`/`quarantined`, `HerdState.treatments`/`disease`/`antibioticScreenPositive`/`milkHoldUntilTick`.
- **Observation/alert**: refusal notices with enabling tool.
- **Recovery action**: dry, treat, clear hold, chain audit.
- **Buyer/disposal gate**: [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]]; [[src/farmbench/engine/food-safety.ts#sharedOutletLotBlock]]; [[src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock]]; [[src/farmbench/engine/drying.ts#effectiveGradeForLot]]; [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]], [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbols**: `lotConsumptionBlock` (`food-safety.ts:858`), `sharedOutletLotBlock` (`food-safety.ts:955`), `effectiveGradeForLot` (`drying.ts:1383`), `livestockSaleGate` (`livestock-sale-gate.ts:476`).
- **Evidence class**: source-verified.

## Assessment

- Grain outlets converge on `effectiveGradeForLot` (`markets.ts:874`, `:1036`) and the shared hold/quarantine gate (`market-system.ts:1540` calls `lotGradeHoldQuarantineBlock`).
- Spot sale calls `lotConsumptionBlock` (`markets-tool-sell-spot.ts:420`); market channels at `market-channels.ts:893`; dairy milk at `dairy-operations.ts:945` via `sharedOutletLotBlock`.
- Donation, neighbour sale, feed diversion, custom slaughter, salvage, insurance and collateral all route through `sharedOutletLotBlock` (`community.ts:294,423`, `insurance.ts:114`, `water-rights.ts:412`), whose outlet union is `SharedConsumptionOutlet`.
- Livestock outlets funnel through `livestockSaleGate`, which checks persisted clinical sickness, arrival standstill, quarantine, material-vector episodes, zone radius, withdrawal and certificate in a fixed order.
- Caller attestation of grade/moisture/health/price is discarded and echoed: [[src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS]] (`tool-validation.ts:77-99`), [[src/farmbench/runner/tool-validation.ts#callerAttestationIgnoredArgs]] (`:102-105`).
- One propagation caveat affects the zone branch (F1), not the grade/hold/withdrawal authority.

**Result: PASS with F1 caveat on zone distance.**
