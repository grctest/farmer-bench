# Gate 03 — Progressive and bounded

Severity and clocks worsen with exposure under published clamps; no unbounded integer and no arbitrary reset.

## Trace tuple

- **Public tool/action and schema**: all state-changing tools plus every Night tick.
- **Registration / availability**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler / engine mutation**: progression helpers below.
- **Scheduler/Night caller**: `agronomy`, `livestock`, `storage` paths in [[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]].
- **Persisted state**: `FieldState.weedSeedbank`, `FieldState.herbicideCarryover`, `FieldState.compaction`, `HerdState.missedMilkings`, `InventoryLotState.wetHoldingHours`, `InventoryLotState.qualityGrade`.
- **Observation/alert**: [[src/farmbench/engine/observe-alerts.ts#namedDeadlines]] (deadline horizon).
- **Recovery action**: dry, treat, till/terminate, cleanup.
- **Buyer/disposal gate**: [[src/farmbench/engine/drying.ts#effectiveGradeForLot]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbols**: [[src/farmbench/engine/soil.ts#advanceWeedSeedbank]], [[src/farmbench/engine/soil.ts#decayHerbicideCarryover]], [[src/farmbench/engine/soil-grading.ts#compactionUplift]], [[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]], [[src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks]].
- **Evidence class**: source-verified.

## Assessment

- Soil pressures are clamped to 0..1 by the invariant hub: [[src/farmbench/engine/state/invariants.ts#assertFieldChemicalState]] bounds `weedSeedbank`, `herbicideCarryover` and work-order-derived `sprayResistance`. Progression is monotone under exposure and decays under cover/herbicide half-life.
- `wetHoldingHours` advances by elapsed hours and refuses non-finite growth (`storage-logistics.ts:830-852`); the lot's `wetHoldingLimitHours` is a published bound.
- `missedMilkings` increments on a missed milking and is reset only by a completed milking ([[src/farmbench/engine/livestock-tick.ts]]), not by an arbitrary caller flag.
- `healthPct` is 0..100 and enforced by [[src/farmbench/engine/state/invariants-livestock.ts#assertLivestock]].

No unbounded counter or arbitrary reset was found in the audited seams. Care-stamp arithmetic has a bounded-input caveat (F4): a future or partial stamp disables rather than worsens the penalty.

**Result: PASS with Low caveat F4.**
