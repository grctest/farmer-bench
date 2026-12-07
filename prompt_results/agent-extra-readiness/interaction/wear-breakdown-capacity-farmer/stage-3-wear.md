# Stage 3: Wear

After real work through `end_phase`, `applyMachineWear` must decay condition
and capacity must respond before grounding.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Wear applied inside the machinery tick |
| Reachable | Pass | Live callers: machinery-system.ts:499, 521; registry inputs.ts:1006; livestock parlor 1801 |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Condition falls by bounded wear (engine/machinery.ts:276-306) |
| Observable | Pass | Condition in status (machinery.ts:688) |
| Settled | Pass | Persisted condition and resale |
| Repeatable | Pass | Deterministic from hours/weather |

## Trace

- Tool/schema: `end_phase` advances the clock; machinery tick runs.
- Registration/availability: `applyMachineWear` exported
  (public/engine.ts:288).
- Handler: `applyMachineWear` in engine/machinery.ts:276.
- Engine mutation: wear points capped at 5 per call, condition floored at 0,
  engine hours accumulated, resale recomputed (286-305).
- Scheduler/Night caller: machinery system per-tick pass
  (machinery-system.ts:499, 521).
- Persisted state/invariants: condition bounded by foundation invariants.
- Observation/alert: `machineWorkRateFactor` slows progress below 70 and stops
  below `GROUNDED_CONDITION` (machinery.ts:374-381).
- Ledger/NAV: resale value falls with condition (`withRecomputedResale`).
- Source symbol: `applyMachineWear` in `src/farmbench/engine/machinery.ts`.
- Evidence class: source-verified.

## Notes

Capacity slots do not fall proportionally with condition; the slot count is
binary at grounding while the work-rate factor absorbs the 40-69 band
(11-F1).
