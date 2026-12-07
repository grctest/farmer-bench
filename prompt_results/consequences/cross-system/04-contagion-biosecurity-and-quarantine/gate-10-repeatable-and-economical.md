# Gate 10 — Repeatable and economical

**Verdict: Not verifiable (source-reviewed, runtime not re-probed).**

A second cycle or 730-day outbreak should terminate without harness faults; no probe was authorized.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `end_phase`, `snapshot`, `restore` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `facade.ts#endPhase`, `#createRun`, `#restoreRun` |
| Engine mutation | `tick.ts#runTick` year rollover |
| Scheduler / Night caller | `CANONICAL_SYSTEM_ORDER` |
| Persisted state | whole `FarmState` |
| Observation / alert | `buildObservation` |
| Recovery action | n/a |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | `scoreFarmRun` |
| Exact source symbol | `src/farmbench/engine/tick.ts#runTick` |
| Evidence class | source-verified + committed-artifact |

## Notes
Bounded episode storage (`FOUNDATION_BOUNDS.maxHealthEpisodes = 64`) prevents unbounded growth, but a
730-day multi-outbreak run was not executed. Support cost is separate from viability: technical support
is Partially functional, economic settlement is fully wired.
