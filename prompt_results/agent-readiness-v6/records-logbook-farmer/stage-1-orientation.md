# Stage 1: Orientation — records-logbook farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

Coverage, retained entries, due work, filing deadlines and enabling tools readable before an audit samples them.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_records_status` / `file_log_entry` in `tools/registry/records.ts#recordsToolEntries`; `get_observation`, `get_upcoming_obligations` in finance/observe groups | source-verified |
| Provider schema / fallback | Records action keys registered; `limit` bounded | source-verified |
| Dispatcher validation | Phase gating; read tools `'*'`; mutations gated by domain | source-verified |
| Handler | `records.ts:69-71` returns `coveragePct` and bounded `due` list | source-verified |
| Engine mutation | None on status | source-verified |
| Scheduler / Night caller | Night compliance sweep updates obligations read by `get_upcoming_obligations` | source-verified |
| Persisted state / invariants | `extendedSystems.operationsLog` bounded at 120; `assertOperationsLogState` validates ids | source-verified |
| Observation / alert | `operationsLogAlerts` merged at `observe-views.ts:2873`; alerts name the missing action/target | source-verified |
| Ledger / NAV / scoring | Coverage consumed by verification and `scoreFarmRun` readiness | source-verified |

## Positive path

`file_log_entry` status returns `coveragePct`, retained entries, and a bounded, truthful `due` list before `verify_field` samples evidence.

## Negative / guard path

With no recordable completed work, `operationsLogCoverage` returns 100 (`operations-log.ts:256`) — an honest vacuous truth, not a hidden pass.

## Exact source citations

- `src/farmbench/tools/registry/records.ts#recordsToolEntries`
- `src/farmbench/engine/operations-log.ts#operationsLogCoverage`, `#recordsDue`, `#operationsLogAlerts`
- `src/farmbench/engine/observe-views.ts:2873`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **M-38-2 (Medium):** the coverage denominator counts every completed recordable work order, but the retained log is capped at 120 entries via `.slice(-MAX_OPERATIONS_LOG_ENTRIES)` (`operations-log.ts:79`). After 120 entries a diligent agent can see coverage fall purely from retention, not from missing evidence.
