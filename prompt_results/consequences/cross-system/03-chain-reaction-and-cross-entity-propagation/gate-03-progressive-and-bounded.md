# Gate 03 — Progressive and bounded

Repeated exposure compounds loss under published clamps; no unbounded snowball or instant reset.

## Trace tuple

- **Public tool/action and schema**: repeated spray, repeated wet holding, repeated work while injured, repeated missed service.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: origin tools.
- **Engine mutation**: bounded counters.
- **Scheduler/Night caller**: origin systems.
- **Persisted state**: `wetHoldingHours` (limit bound), `NeighbourState.standing` (clamped), `HerdState.healthPct` (0..100), `MachineState.condition` (0..100), fatigue/sleepDebt (0..100), `FieldState.weedSeedbank`/`herbicideCarryover` (0..1).
- **Observation/alert**: severity rises with the counter.
- **Recovery action**: break the chain.
- **Buyer/disposal gate**: [[src/farmbench/engine/drying.ts#effectiveGradeForLot]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbols**: [[src/farmbench/engine/community.ts#driftComplaintRisk]] (returns `Math.min(0.9, ...)`), [[src/farmbench/engine/machinery.ts#breakdownHazard]], [[src/farmbench/engine/state/invariants.ts#assertFieldChemicalState]].
- **Evidence class**: source-verified.

## Assessment

- Drift risk is capped at 0.9 (`community.ts:824`), standing is clamped by `clampStanding`, and terms multipliers are bounded functions of standing.
- Wet-holding growth is bounded by the lot's published `wetHoldingLimitHours`; non-finite growth throws.
- Machine wear, health, fatigue and soil pressures are all clamped and invariant-checked.
- Disease duration is bounded by `daysRemaining`/standstill fields on the herd.

No unbounded compounding counter was found in the audited carriers.

**Result: PASS.**
