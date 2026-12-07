# Gate 10 — Repeatable and economical

**Verdict: Not verifiable (source-reviewed, runtime not re-probed).**

The second-cycle and 730-day termination paths exist in source, but no authorized probe was run,
so determinism and terminal-state behaviour are asserted from code structure, not observed.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `end_phase`, `snapshot`, `restore` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `facade.ts#endPhase`, `#createRun`, `#restoreRun` |
| Engine mutation | `tick.ts#runTick` year rollover |
| Scheduler / Night caller | `tick.ts#CANONICAL_SYSTEM_ORDER` |
| Persisted state | whole `FarmState` |
| Observation / alert | `buildObservation` |
| Recovery action | n/a |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | `scoreFarmRun` |
| Exact source symbol | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow` |
| Evidence class | committed-artifact + source-verified |

## Notes
- Determinism is structurally supported: `core/canonical.ts#compareCodeUnits` replaces locale sorts,
  and `systemSeed` is the single seed resolver. Snapshots store and re-verify a state hash on read.
- Support cost is separate from viability: the audit's technical-support verdict (Partially functional)
  is independent of the economic NAV basis (fully wired).
- **Not verified at runtime**: seeds 2/3 and the 730-day carry-over run. Recorded as a gap, not a pass.
