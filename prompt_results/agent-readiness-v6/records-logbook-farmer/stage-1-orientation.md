# Stage 1 — Orientation

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`get_records_status`, `get_observation`, `get_upcoming_obligations`; coverage, retained entries, due work, filing deadlines and enabling tools.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | status/observation/obligation tools registered once. | source-verified |
| Reachable | phase `'*'` reads. | source-verified |
| Executed | read-only projections. | source-verified |
| Effective | coverage/due derive from `operations-log.ts`. | source-verified |
| Observable/recoverable | `operationsLogAlerts` names missing records. | source-verified |
| Settled/durable | no cash effect. | source-verified |
| Repeatable/economical | stable repeated reads. | source-verified |

## Complete trace
- **Tool/action and schema:** `get_records_status`, `get_observation`, `get_upcoming_obligations`.
- **Handler:** `registry/info-records.ts` / `registry/observability.ts` entries.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** `assertOperationsLogState`.
- **Observation/alert:** `buildObservation` + `operationsLogAlerts:265`.
- **Ledger/NAV:** none.
- Exact symbols: src/farmbench/engine/operations-log.ts#operationsLogCoverage:250 / #recordsDue:245 / #operationsLogAlerts:265; src/farmbench/engine/observe.ts#buildObservation.

## Positive path
Read records status before an audit; see coverage and due work.

## Negative / guard path
Read with no completed work; assert coverage 100 and empty due list.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
