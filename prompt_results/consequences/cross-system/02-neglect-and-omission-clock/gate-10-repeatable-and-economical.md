# Gate 10 — Repeatable and economical

**Verdict: Not verifiable (source-reviewed, runtime not re-probed).**

A 730-day neglect run should reach terminal state without harness faults, but no probe was authorized.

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
- Determinism is structurally supported (`compareCodeUnits`, `systemSeed`), but multi-season
  termination is not observed.
- Support cost is reported separately from viability: technical support is Partially functional,
  economic settlement is fully wired.
- **Not verified**: seed 2/3 and 730-day runs.
