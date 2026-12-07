# Stage 2 — Retention

Does `controlledDrainageRetention` grow with days blocked and bound the retained
share from state?

## Evidence matrix

| Property | Holds? | Source | Evidence class |
| --- | --- | --- | --- |
| Reads state (`outletControl`, `outletSetDay`) | Yes | `src/farmbench/engine/water-operations.ts:703-716` | source-verified |
| Grows with days since controlled set | Yes (max 30 days) | `water-operations.ts:714-715` | source-verified |
| Grows with days *blocked* | No | `water-operations.ts:712-715` | source-verified |
| Bounded | Yes, `[0.35, 0.6]` for controlled, 0 otherwise | `water-operations.ts:712-715` | source-verified |
| Zero when free drainage | Yes | `water-operations.ts:712` | source-verified |

## Per-stage trace

- **Tool/schema:** `set_outlet` (mode) and block/unblock action.
- **Registration/availability:** water-operations registry
  (`tools/registry/water-operations.ts:305,339-344`).
- **Handler:** `controlledDrainageRetention` (`water-operations.ts:703`).
- **Engine mutation:** `outletControl`/`outletSetDay` at
  `water-operations.ts:665-666`; `outletBlocked` at `:305`.
- **Scheduler/Night caller:** `agronomy-field-weather.ts:308`, `tile-drainage.ts:13`.
- **Persisted state/invariants:** drainage fields validated by
  `assertFieldDrainage`.
- **Observation/alert:** stage 1.
- **Ledger/NAV:** none.
- **Source symbol:** `controlledDrainageRetention` (`water-operations.ts:703`).
- **Evidence class:** source-verified.

## Assessment

Partially functional. The helper is live and bounded, but it models *controlled
drainage* (water-table retention), not a *blocked* outlet. Blocking is handled
by a separate fixed factor (`tile-drainage.ts:192`, `0.25`). The lens says the
retained share grows with days blocked; it does not. FB-CD-01.
