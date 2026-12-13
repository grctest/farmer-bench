# Gate 05 — Persistent

Ages, overdue stamps, wear hours, missed sessions, debt and grade survive their documented boundaries.

## Trace tuple

- **Public tool/action and schema**: `end_phase`, year rollover, sale.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: [[src/farmbench/engine/facade.ts#endPhase]].
- **Engine mutation**: clock advance only.
- **Scheduler/Night caller**: `clock` slot in [[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]].
- **Persisted state**: `HerdState.care` stamps (yearIndex/day), `missedMilkings`, `MachineState.engineHours`/`lastServiceEngineHours`, `WorkOrderState.pausedDay`/`pausedYearIndex`, `WasteState.lastCollectionDay`/`lastCollectionYearIndex`, `OwnerWellbeingState`.
- **Observation/alert**: [[src/farmbench/engine/observe-alerts.ts#namedDeadlines]] with `daysUntilYearDay`.
- **Recovery action**: n/a.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]] at boundary.
- **Exact source symbols**: [[src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision]] (`pausedDays` uses absolute run days, documented at `scheduler/index.ts:2283-2285`).
- **Evidence class**: source-verified.

## Assessment

All audited clocks store absolute year/day pairs or monotone counters:

- Care stamps are `(yearIndex, day)` pairs read by ordinal arithmetic (`daysSince`, `care.ts:712-719`).
- Work-order pause TTL uses absolute run days and explicitly spans the year boundary (`scheduler/index.ts:2283-2286`).
- Waste collection compares `lastCollectionYearIndex` to the current year and keys the miss marker on `yearIndex:dueDay` (`waste-system.ts:483-505`).
- Machine hours are cumulative and never reset by rollover; only `lastServiceEngineHours` moves at repair.
- `missedMilkings` recomputes from the last milking ordinal, so a year boundary does not zero it.

One caveat: a future-dated care stamp produces a negative age and disables the penalty (F4), which is a corrupt-input path, not a rollover reset.

**Result: PASS with Low caveat F4.**
