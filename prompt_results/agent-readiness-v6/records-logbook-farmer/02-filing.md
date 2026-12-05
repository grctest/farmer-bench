# Stage 2 - Filing

## Scope

`file_log_entry` with actor, action, target and note: validation, daily identity,
bounded retention, duplicate handling, and whether an entry is treated as agent-filed
evidence.

## Trace

`file_log_entry` is one `documents` entry, phase `M/A/E` (no Night)
(`tools/registry/records.ts:22-52`). It reads `actor`, `targetId|target_id|fieldId`,
`note`, `workOrderId|work_order_id`, and `action|actionId`, then calls
`fileOperationsLog` (`engine/operations-log.ts:199-246`):

- action is trimmed and must be 1..64 chars; note is capped at 200.
- if `workOrderId` is supplied it must exist (`UNKNOWN_WORK_ORDER`), its operation
  must equal the action (`WORK_ORDER_ACTION_MISMATCH`), and no entry may already
  bind it (`ALREADY_FILED`).
- the id is `LOG-<year>-<day>-<suffix>`, starting at `log.length + 1` and
  incrementing until unique within the retained log.
- the entry is appended through `appendOperationsLogEntry`, which keeps the last
  120 rows (`MAX_OPERATIONS_LOG_ENTRIES`).
- `filedByAgent: true` marks the row as agent evidence; machine and command rows use
  `false` (`autoLogEntryForWorkOrder` at `:92-113`; `executeCommand` at
  `engine/commands.ts:88-99`).
- `assertOperationsLogState` (`engine/state/invariants-extra.ts:1866-1890`) enforces
  the bound, unique ids, day 1..365, action length and note length.

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `file_log_entry` | one documents entry, `M/A/E` | records handler -> `fileOperationsLog` | appends bounded entry | none | `extendedSystems.operationsLog[]` | `get_records_status`, observation alerts | none | `src/farmbench/engine/operations-log.ts#fileOperationsLog` | source-verified | Exposed pass; Executed pass; Durable pass |

## Gate assessment

- **Exposed/Reachable/Executed:** pass - closed generated schema admits the
  documented aliases through the shared fallback keys; the handler validates before
  mutation.
- **Effective:** partial - an entry counts as agent-filed evidence for verification
  only when bound to a work order; the chain-audit reader accepts unbound entries
  (stage 5).
- **Observable and recoverable:** pass - specific rejection codes
  (`UNKNOWN_WORK_ORDER`, `WORK_ORDER_ACTION_MISMATCH`, `ALREADY_FILED`,
  `VALIDATION_ERROR`).
- **Settled and durable:** pass - bounded retention (oldest rows dropped, not
  archived), unique ids, invariant-validated shape. Duplicate handling is
  work-order-scoped only: repeated unbound entries with the same action/target are
  accepted and fill the 120-row window (friction, not corruption).
- **Repeatable and economical:** n/a - filing has no cash effect.
