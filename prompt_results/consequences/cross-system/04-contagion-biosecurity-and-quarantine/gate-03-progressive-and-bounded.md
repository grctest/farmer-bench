# Gate 03 — Progressive and bounded

Pressure, mortality, withdrawal and quarantine progress under published clamps; no instant reset.

## Trace tuple

- **Public tool/action and schema**: repeated exposure, missed treatment, movement.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: origin tools.
- **Engine mutation**: bounded counters.
- **Scheduler/Night caller**: `livestock` disease/health passes.
- **Persisted state**: `HerdDiseaseState.daysRemaining` (relative countdown), withdrawal ticks, `healthPct` (0..100), head.
- **Observation/alert**: severity over time.
- **Recovery action**: treat.
- **Buyer/disposal gate**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbols**: `livestock-disease.ts:212` (single decrement), `:256-258` (clear at ≤0), [[src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining]].
- **Evidence class**: source-verified.

## Assessment

- Disease countdown decrements once per disease pass and clears only at ≤ 0; nothing resets it at a day boundary.
- Withdrawal ticks are derived from treatment records and the clock, and expire only when actually elapsed.
- Health is clamped 0..100 and checked by [[src/farmbench/engine/state/invariants-livestock.ts#assertLivestock]].
- Quarantine/zone days decrement on their own clock.

One auditability caveat: `HerdDiseaseState.daysRemaining` is relative with no absolute until stamp (F3), so a boundary mishap would not be detectable from state alone; source shows a single decrement, so this is Low.

**Result: PASS with Low caveat F3.**
