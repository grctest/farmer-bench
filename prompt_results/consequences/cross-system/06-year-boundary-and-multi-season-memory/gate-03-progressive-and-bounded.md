# Gate 03 — Progressive and bounded

Legacy effects age and compound under clamps; no unbounded carry or instant reset.

## Trace tuple

- **Public tool/action and schema**: repeated neglect.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: origin tools.
- **Engine mutation**: bounded pressures.
- **Scheduler/Night caller**: agronomy/livestock.
- **Persisted state**: `weedSeedbank`/`herbicideCarryover` (0..1), `compaction`/`deepCompaction` (0..1), `healthPct` (0..100), standing (clamped).
- **Observation/alert**: severity.
- **Recovery action**: rip/prune/treat.
- **Buyer/disposal gate**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbols**: [[src/farmbench/engine/state/invariants.ts#assertFieldChemicalState]], [[src/farmbench/engine/soil-grading.ts#deepCompactionCarryover]], [[src/farmbench/engine/yield.ts#soilMemoryYieldFactor]].
- **Evidence class**: source-verified.

## Assessment

- Soil pressures are 0..1 and invariant-checked; seedbank grows under escapes and decays under cover; herbicide carryover decays by half-life.
- Deep compaction is bounded 0..1 and factored into yield and NAV.
- Standing is clamped; disease countdown bounded by its duration.
- Perennial age and yield history are bounded collections.

No unbounded carry was found. One bounded-but-unapplied disclosure exists (F1): the alert computes a decayed factor but the persisted field does not decay.

**Result: PASS with Low caveat F1.**
