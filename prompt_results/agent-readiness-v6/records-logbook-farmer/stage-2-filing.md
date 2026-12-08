# Stage 2 — Filing

`file_log_entry` with actor, action, target, note: validation, daily identity, bounded
retention, duplicate handling, and whether an entry is treated as agent-filed evidence.

## Tools / symbols

- `src/farmbench/engine/operations-log.ts#fileOperationsLog`
- Registry: `src/farmbench/tools/registry/records.ts#recordsToolEntries`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `file_log_entry` registered | source-verified |
| Reachable | no prerequisite for a manual entry; work-order-bound entry requires the order | source-verified |
| Executed | `fileOperationsLog` validates action length, binds actor | source-verified |
| Effective | entry persisted with `filedByAgent: true` | source-verified |
| Observable | appears in coverage/due computations | source-verified |
| Settled/durable | bounded at 120 entries | source-verified |
| Repeatable | duplicate work-order entry returns `ALREADY_FILED` | source-verified |

## Trace

- **Validation:** empty or >64-char action → `VALIDATION_ERROR` (`:203-206`).
- **Daily identity:** `LOG-<year>-<day>-<suffix>` with collision loop (`:224-230`).
- **Work-order binding:** unknown order → `UNKNOWN_WORK_ORDER`; action mismatch →
  `WORK_ORDER_ACTION_MISMATCH`; duplicate → `ALREADY_FILED` (`:209-223`).
- **Actor:** bound to the order's operator when a work order is named, else `owner`
  (`:210-219`).
- **Note:** truncated to 200 chars (`:239`).
- **Agent-filed evidence:** `filedByAgent: true` (`:241`) distinguishes it from the
  machine-filed `filedByAgent: false` auto entries.

## Assessment

**Functional (source).** Entries are validated, identified, bounded, deduplicated by work order,
and marked as agent-filed.

Enhancement pass: the work-order binding checks existence and action only; the order's status and
field are not validated (`operations-log.ts:209-223`), so an entry can be filed before the work is
complete and later counts as its record. See NEW-01 in
[findings-and-fixes.md](findings-and-fixes.md); the manual-entry assessment is unchanged.
