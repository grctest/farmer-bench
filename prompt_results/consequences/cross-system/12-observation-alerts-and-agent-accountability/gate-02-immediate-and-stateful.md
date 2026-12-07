# Gate 2 — Immediate and stateful

**Verdict: pass.**

The first damage changes persisted state and the observation reads that same truth.

| Field | Trace |
|---|---|
| Public tool/action and schema | domain action tools; `get_observation` |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | domain engine writes (e.g. `machinery-system.ts`, `sprayer-hygiene.ts`, `livestock-health.ts`) |
| Scheduler/Night caller | Night damage passes |
| Persisted state | the written entity field |
| Observation/alert | `buildObservation` derives the alert from the persisted field |
| Recovery action | named enabling tool |
| Buyer/disposal gate | sale gate reads the same field |
| Ledger/NAV settlement | posting tied to the same event |
| Exact source symbol | `src/farmbench/engine/observe.ts#buildObservation`, `#observationDelta` |
| Evidence class | source-verified |

Notes: alerts are derived from state, not from a separate mutable alert store, so
they cannot disagree with settlement about the damage.
