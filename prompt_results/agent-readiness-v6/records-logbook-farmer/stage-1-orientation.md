# Stage 1 — Orientation (records farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**; runtime not re-probed.

## Scope
`get_records_status`, `get_observation`, `get_upcoming_obligations`: coverage, retained entries, due work, filing deadlines, enabling tools before an audit samples them.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_records_status` at `records.ts:55`; obligations/status reads in finance/compliance registries. | source-verified |
| Reachable | Read tools are provider-visible under `registry.ts:741,715`. | source-verified |
| Executed | Dispatcher `invokeTool:901` routes reads; no mutation. | source-verified |
| Effective | `recordsToolEntries` exposes `operationsLogCoverage` (`records.ts:69`), plus audit-readiness fields. | source-verified |
| Observable/recoverable | `operationsLogAlerts:265` and `buildObservation:2702` disclose gaps and enabling tools. | source-verified |
| Settled/durable | Read-only; no posting. | source-verified |
| Repeatable/economical | Pure reads; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `get_records_status`, `get_observation`, `get_upcoming_obligations`.
- **Registration/availability:** `records.ts:55`; `finance.ts` obligations entries; `TOOL_REGISTRY:579`.
- **Handler:** records/finance read handlers.
- **Engine mutation:** none.
- **Scheduler/Night caller:** obligations derived from compliance sweep (`compliance.ts:245,557`) and finance entries (`finance.ts:203-207`).
- **Persisted state/invariants:** log entries and filed reports; `assertOperationsLogState` (`invariants-extra.ts:1750`).
- **Observation/alert:** `operationsLogAlerts:265`, `buildObservation:2702`.
- **Ledger/NAV:** none at read time.
- **Exact symbols:** `src/farmbench/tools/registry/records.ts:55,69`; `src/farmbench/engine/operations-log.ts:265`; `src/farmbench/engine/observe.ts:2702`.

## Positive path
Open status after filing all due work; assert 100 coverage and no gap alerts.

## Negative / guard path
Open status with a completed unrecorded order; assert a per-work-order gap alert (subject to M-38-1/M-38-2 in stage 3).

## Findings raised in this stage
None.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder`, `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders`, `src/farmbench/engine/commands.ts#executeCommand`. Historical stage analysis above is retained; no runtime probe was run.
