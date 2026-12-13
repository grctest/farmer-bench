# Gate 05 — Persistent

Every listed stamp survives tick, phase and day-365 rollover for its documented duration.

## Trace tuple

- **Public tool/action and schema**: `end_phase`, rollover, snapshot restore.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: [[src/farmbench/engine/facade.ts#endPhase]].
- **Engine mutation**: clock advance only.
- **Scheduler/Night caller**: `clock`.
- **Persisted state**: `FieldState` (`weedSeedbank`, `herbicideCarryover`, `compaction`, `deepCompaction`, `rootingDepthCm`, `fieldHistory`, `serviceCreditPostedYearIndex`), `HealthEpisodeState.startedYearIndex`, `HerdState.quarantineUntilDay`, perennial block age/history, `LedgerState`, obligations, standing, `InventoryLotState` quality stamps, `NoticeState.yearIndex`.
- **Observation/alert**: [[src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts]], [[src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts]], [[src/farmbench/engine/observe-alerts.ts#daysUntilYearDay]].
- **Recovery action**: n/a.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbols**: [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]], [[src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow]].
- **Evidence class**: source-verified.

## Assessment

All audited legacy fields are persisted JSON state with absolute ordinals, bounded counters or append-only history; none is keyed to "yesterday" or a phase-local index. Snapshot parsing rejects a row whose digest does not match, so a restored run cannot silently reclassify damage.

Caveats: `HerdDiseaseState.daysRemaining` is relative (F2), and a notice missing `yearIndex` is defaulted differently by different readers (F3). Neither is a rollover reset in current source.

No silent day-365 reset was found. No replay was executed.

**Result: PASS with Low caveats F2/F3.**
