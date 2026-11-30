# Gate 02 — Immediate and stateful (barley)

Gate statement: the first material barley effect mutates persisted stand, protein, disease-pressure, moisture, grade, work-order, inventory or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Fertiliser and harvest mutate persisted N, moisture, grade | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Registration/availability predicate | Args normalized before mutation | `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` |
| Handler | Dispatcher commits or rolls back | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | N converts to protein; quality overlay sets grade; infection pressure sets disease | `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen`, `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`, `src/farmbench/engine/pests.ts#diseaseInfectionPressure` |
| Scheduler/Night caller | Wet clock starts at harvest | `src/farmbench/engine/drying.ts#withWetHoldingClockAtHarvest` |
| Persisted state | Protein pct, disease pressure, lot moisture/grade persist | Lot + stand state |
| Observation/alert | Risk readout from persisted lot | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Aeration/drying mutate lot | `src/farmbench/engine/drying.ts#aerateGrainLot` |
| Buyer/disposal gate | Grade discount reads persisted grade | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | N, seed, fuel post once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Gap | Germination immediate loss has no persisted consumer | MISSING — germination state transition for overheated/wet barley |

Verdict: Partially functional
Evidence class: source-verified
