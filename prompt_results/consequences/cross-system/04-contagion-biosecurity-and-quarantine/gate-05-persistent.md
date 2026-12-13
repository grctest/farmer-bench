# Gate 05 — Persistent

Episode, standstill, quarantine, withdrawal, residue and hold survive their documented boundaries.

## Trace tuple

- **Public tool/action and schema**: `end_phase`, rollover, delayed sale.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: [[src/farmbench/engine/facade.ts#endPhase]].
- **Engine mutation**: clock advance.
- **Scheduler/Night caller**: `clock` slot.
- **Persisted state**: `HealthEpisodeState.startedYearIndex`, `HerdState.quarantineUntilDay`, withdrawal records, `InventoryLotState.lotHoldUntilTick`, `residueTestResult`, `HerdState.milkHoldUntilTick`.
- **Observation/alert**: deadlines with cross-year `daysUntil`.
- **Recovery action**: n/a.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbols**: `daysUntilYearDay` (`observe-alerts.ts:493-501`), [[src/farmbench/engine/state/record-state.ts#NoticeState]].
- **Evidence class**: source-verified.

## Assessment

- Episodes, quarantine day, hold ticks and residue results are absolute or persisted booleans/objects, not phase-local.
- Withdrawal length is carried by the treatment record with dates, so it survives rollover until elapsed.
- `NoticeState.yearIndex` prevents a prior-year notice from reading as current (`observe-alerts.ts:3763`).
- `HerdDiseaseState.daysRemaining` is relative but decremented once and never reset at rollover; the absolute anchor is the paired episode `startedYearIndex` (F3 auditability note).

No silent reset was found. No replay was executed.

**Result: PASS.**
