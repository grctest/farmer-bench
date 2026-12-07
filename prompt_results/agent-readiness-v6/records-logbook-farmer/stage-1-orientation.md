# Stage 1 — Orientation

`get_records_status`, `get_observation`, `get_upcoming_obligations`: verify coverage,
retained entries, due work, filing deadlines and enabling tools are readable before an
audit samples them.

## Tools / symbols

- `src/farmbench/tools/registry/records.ts#recordsToolEntries`
- `src/farmbench/engine/operations-log.ts#operationsLogCoverage`, `#recordsDue`,
  `#operationsLogAlerts`
- `src/farmbench/engine/observe.ts#buildObservation`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | records tools registered once | source-verified |
| Reachable | read-only | source-verified |
| Executed | handler projects persisted log/work-order state | source-verified |
| Effective | coverage 0..100 from matching entries (`operations-log.ts:292-309`) | source-verified |
| Observable | `operationsLogAlerts` names unrecorded work (`:312-324`) | source-verified |
| Settled/durable | reads only | source-verified |
| Repeatable | deterministic | source-verified |

## Trace

- **Coverage arithmetic:** recordable completed orders (last 120) vs due count
  (`operations-log.ts:292-309`); returns 100 with no recordable work.
- **Due list:** `recordsDue` slices to `MAX_DUE_RECORD_ALERTS = 12` (`:287-289`).
- **Alerts:** one medium alert per due order carrying the action and target (`:312-324`).
- **Retention:** `MAX_OPERATIONS_LOG_ENTRIES = 120` (`:14`); `appendOperationsLogEntry`
  keeps the last 120 (`:75-85`).

## Assessment

**Functional (source).** Coverage, due work and alerts are readable and derived from
persisted truth. The due list is truncated to 12, which is documented.
