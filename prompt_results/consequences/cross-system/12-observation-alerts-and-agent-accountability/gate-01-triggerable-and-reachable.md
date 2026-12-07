# Gate 1 — Triggerable and reachable

**Verdict: pass.**

A real state change creates the damage and the observation path is reachable by a live caller, not a fixture.

| Field | Trace |
|---|---|
| Public tool/action and schema | `get_observation`, domain read tools (`observability.ts#observabilityToolEntries`, `w3-read-tools.ts#w3ReadToolEntries`), work-order and recovery tools |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState` |
| Handler | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | damage written by domain engines; observation reads it via `src/farmbench/engine/observe.ts#buildObservation` |
| Scheduler/Night caller | observation built each phase; Night passes write damage |
| Persisted state | the damaged entity state the alert describes |
| Observation/alert | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` (line ~2631), `#namedDeadlines` |
| Recovery action | the alert's `enablingTool` |
| Buyer/disposal gate | n/a |
| Ledger/NAV settlement | n/a |
| Exact source symbol | `src/farmbench/engine/observe.ts#buildObservation` |
| Evidence class | source-verified |

Notes: `buildObservation` is the single observation authority consumed by
`buildDayPrompt` (`prompt.ts:518`).
