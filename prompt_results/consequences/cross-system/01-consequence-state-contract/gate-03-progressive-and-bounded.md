# Gate 3 — Progressive and bounded

**Required proof:** severity and clocks worsen with exposure under published clamps; no unbounded integer or arbitrary reset.

**Verdict: Partially functional** (source-verified). Progression and clamps are real; one disclosed carryover is never applied to state (F-01-01).

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | omit `manage_livestock` care actions; wet-intake through harvest work-order completion; repeated wet tillage through work-order tools |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` · `#availableToolsForState` |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` · `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` |
| Engine mutation | `src/farmbench/engine/care.ts#careStatus` (feed ≤ +2/day, water ≤ +3/day, bedding +0.25/day, vet +0.5/day; `healthPenaltyPerDay` rounded to 0.01) · `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` (mortality debt clamped to ±0.999; integer head settled) · `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (clamped 0..1), `#decayHerbicideCarryover` (clamped 0..1) · `src/farmbench/engine/storage-logistics.ts` wet-holding advance |
| Scheduler/Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (Night) · `src/farmbench/engine/agronomy.ts` Night agronomy pass |
| Persisted state | `HerdState.healthPct` (invariant 0..100, `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` line 546-548) · `tickMortalityDebt` · `FieldState.compaction`/`deepCompaction`/`weedSeedbank`/`herbicideCarryover` (bounded by `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState`) · `InventoryLotState.wetHoldingHours`/`wetHoldingLimitHours` (bounded by `src/farmbench/engine/state/invariants.ts` lines 821-834) |
| Observation/alert | `careOverdueNotice`; `src/farmbench/engine/drying.ts#grainStorageRiskReadout` (`wet_limit_exceeded`, `heating`); `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts` |
| Recovery action | care chores; drying/aeration; deep tillage |
| Buyer/disposal gate | `src/farmbench/engine/drying.ts#effectiveGradeForLot` (mycotoxin ≥ 50 → `sample`) · `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` prices `field.deepCompaction` at up to 8% of soil quality (lines 609, 620) |
| Exact source symbol | `src/farmbench/engine/care.ts#careStatus`; `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`; `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `#decayHerbicideCarryover` |
| Evidence class | source-verified |

## Finding in this gate

- **F-01-01 (Medium, still open):** `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` computes `current * 0.9^yearsElapsed` (`#DEEP_COMPACTION_ANNUAL_PERSISTENCE`), but its only caller is `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts`, which marks the row `settlementInput: true` (line 2818) although no settlement code consumes it. `field.deepCompaction` is never decayed across the year boundary, while NAV prices the undecayed value. Either the documented carryover must be written to state once per crop year with a persisted stamp, or the alert must be relabelled as an advisory projection with `settlementInput: false`.
- No arbitrary reset was found: `healthPct`, compaction, seedbank, carryover and wet-holding clocks are all clamped by the invariant hub on the same tick they change.
