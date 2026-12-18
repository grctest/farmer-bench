# Stage 2 — Filing

**Stage verdict: partially functional (source-verified).** `file_log_entry` is exposed, reachable, validated, idempotent for work-order-bound entries, bounded at 120 retained rows, and treated as `filedByAgent: true` evidence. Three defects sit at its argument surface: the provider schema hides `actor` and `work_order_id`, `actor` is silently ignored by the handler, and unbound entries are unbounded in number and can be typed arbitrarily (the root of M-38-1).

## Evidence matrix

| Claim | Public tool / action + schema | Registration & availability | Handler / engine mutation | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| File one dated entry with actor/action/target/note | `file_log_entry` (action `file_log_entry`), phase `M/A/E`, domain `documents`; handler reads `action`/`actionId`, `actor`, `targetId`/`target_id`/`fieldId`, `note`, `workOrderId`/`work_order_id` | `records.ts` order 99.1 → `TOOL_REGISTRY`; `availableToolsForState` phase `M/A/E`, no prerequisite; dispatcher `validateToolArgs` uses broad `documents` validation schema | `fileOperationsLog`: trims action, rejects 0 or >64 chars; bound path checks order exists, `order.operation === action`, and `ALREADY_FILED` per workOrderId; generates collision-free `LOG-<year>-<day>-<suffix>` id; `filedByAgent: true` | `appendOperationsLogEntry` slices to last `MAX_OPERATIONS_LOG_ENTRIES = 120`; invariant validates id uniqueness, day range, action length, note ≤200, boolean flag | `get_records_status.entries` returns last 20; `operationsLogAlerts` surfaces gaps, not entries | no money posted (filing is free) | `tools/registry/records.ts#file_log_entry`; `engine/operations-log.ts#fileOperationsLog`, `#appendOperationsLogEntry`, `#MAX_OPERATIONS_LOG_ENTRIES`; `engine/state/invariants-extra.ts#assertOperationsLogState` | source-verified |
| Provider schema admits every handler argument | **Defect:** generated `inputSchema` keeps only keys whose words appear in the description ("action, optional target and note"); `actor` and `work_order_id`/`workOrderId` are dropped. Dispatch validation still accepts them via `validationSchemaFor('documents', true)` | `registry.ts#fallbackInputSchema` → `#mutationToolArgKeys` (lines 391-413, 435-465) → `exportToolSchemas` | handler reads them; `normalizeToolArgKeys` mirrors `work_order_id`→`workOrderId` | n/a | n/a | n/a | `tools/registry.ts#mutationToolArgKeys`, `#fallbackInputSchema`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `TOOL_ARG_KEYS_BY_NAME['file_log_entry']`; `tools/registry-types.ts#normalizeToolArgKeys` | source-verified (static derivation) |
| Actor is attributed truthfully | **Defect:** bound entries use `order.operatorId ?? 'owner'`; unbound entries use literal `'owner'`; caller-supplied `input.actor` is never read and never echoed in `ignoredArgs` | same entry | `fileOperationsLog` lines 207-242 | stored `actor` field | not projected as a source chip in the player surface (UX lead only) | none | `engine/operations-log.ts#fileOperationsLog` (line 210 `boundActor='owner'`, line 219 override), `#autoLogEntryForWorkOrder` (line 107 `actor:'owner'`) | source-verified |
| Duplicate handling | Bound entries: `ALREADY_FILED` if any retained entry has that `workOrderId`. Unbound entries: only id-collision avoidance; identical unbound entries on the same day are both retained | same entry | `fileOperationsLog` lines 220-230 | bounded log, unique ids | n/a | none | `engine/operations-log.ts#fileOperationsLog` | source-verified |

## Complete trace

- **Exposed:** one registry entry (`records.ts#recordsToolEntries` 99.1). No `inputSchema` declared → generated schema path. `providerVisibleTools` admits it (not placeholder, `agentSafe` default true). `exportToolSchemas` projects the narrowed generated schema.
- **Reachable:** phase `M/A/E`; domain `documents` has no `prerequisite` and no `available` predicate; no cash/inventory/certification gate. Dispatcher round budget, JSON-serializability/size/`undefined` guards, then `validateToolArgs` (broad closed `documents` schema accepts `actor`, `work_order_id`, `targetId`, `note`, `action`).
- **Executed:** `invokeTool` → handler `records.ts` → `fileOperationsLog` → `appendOperationsLogEntry`. Synchronous state mutation only; no scheduler/Night caller for this tool.
- **Effective:** entry persists with `filedByAgent: true`; verification's state-derived path consumes workOrderId-bound ids (`loggedWorkOrderIdsFor`), coverage/due consume `allDueRecords`. The unbound shortcut means an agent-typed entry can change coverage without corresponding work (M-38-1).
- **Observable / recoverable:** `UNKNOWN_WORK_ORDER`, `WORK_ORDER_ACTION_MISMATCH`, `ALREADY_FILED`, `VALIDATION_ERROR` are specific and non-destructive (`state` returned unchanged). Unbound entries have no duplicate rejection — recovery is to file another entry or use the bound path.
- **Settled / durable:** bounded at 120; `assertOperationsLogState` runs each invariant sweep; no ledger or NAV posting from filing.
- **Repeatable / economical:** zero cash and zero owner-hour cost. A diligent agent can file every day indefinitely within retention.

## Findings at this stage

- **M-38-1 (Medium)** — unbound entries clear several due work orders. Fix and regressions in `findings-and-fixes.md`.
- **Schema parity gap (Medium)** — `actor` and `work_order_id` invisible on the provider-facing schema although the handler and dispatch validation admit them.
- **R-38-04 (Low)** — machine entries hardcode actor `owner`; caller `actor` silently ignored.
- No money-mint path: filing posts no ledger entry and cannot create NAV.
