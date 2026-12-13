# Gate 03 — Progressive and bounded

Repeated omission worsens state under published clamps; a single later action cannot erase accumulated debt.

## Trace tuple

- **Public tool/action and schema**: care/milk/service/waste tools.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: recovery tools (see gate 07).
- **Engine mutation / persisted state**: `healthPct` (0..100), `missedMilkings` (cap 3), machine wear/condition (0..100), fatigue/sleepDebt (0..100), waste liability (per-tick cap).
- **Scheduler/Night caller**: daily systems.
- **Observation/alert**: severity-ranked alerts.
- **Recovery action**: chore/service.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbols**: [[src/farmbench/engine/care.ts#careStatus]], [[src/farmbench/engine/dairy-operations.ts#missedMilkingFactor]], [[src/farmbench/engine/machinery.ts#applyMachineWear]], [[src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing]].
- **Evidence class**: source-verified.

## Assessment

- Care penalties are per-day and bounded per task (`Math.min(2, ...)` feed, `Math.min(3, ...)` water), and `healthPct` is clamped 0..100. A later chore resets the last-done stamp but does not erase the health already lost, so accumulated debt persists as lower health.
- `missedMilkingFactor` is `max(0, 1 - missed*0.15)` with `missed` capped at 3, so the worst cut is 45% and a later double session cannot exceed `milkingsPerDay` sessions for the day (`livestock-tick.ts:1024-1033`).
- Fatigue/sleep debt clamp 0..100 and rest clears bounded amounts (-18/-25), never to zero in one day.
- Machine wear is bounded by condition 0..100; repair resets `lastServiceEngineHours` but not `engineHours`/odometer.

One exception to "a later action cannot erase debt": the vet-care penalty is skipped while the herd has tick reserves (F1), so a fed herd's vet neglect does not accumulate at all. The care-ring exactly-once weakness is F2.

**Result: PARTIAL — F1, F2.**
