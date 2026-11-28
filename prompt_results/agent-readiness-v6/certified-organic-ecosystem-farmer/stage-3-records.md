# Stage 3 — Records and logbook

**Verdict:** Fully functional. Machine-filed entries from completed work orders are live; the command-driven helper is intentionally unwired and documented as such, so it is not an advertised loop.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Agent filing | `src/farmbench/tools/registry/records.ts#recordsToolEntries:24` (`file_log_entry`) | source-verified | pass |
| Due records / coverage | `src/farmbench/engine/operations-log.ts#recordsDue:245`, `#operationsLogCoverage:250`, `#get_records_status` | source-verified | pass |
| Auto-recorded work orders | `operations-log.ts#withAutoRecordedWorkOrders:136`, `#loggedActionsFor:160` | source-verified | pass |
| Live auto-log caller | `src/farmbench/engine/scheduler/index.ts:2077` (`recordCompletedWorkOrder`) | source-verified | pass (now-fixed) |
| Verification accepts filed actions | `src/farmbench/engine/verification.ts#evaluateVerificationCheck:253` | source-verified | pass |
| `executeCommand` | `src/farmbench/engine/commands.ts#executeCommand:69`, marked `@intentional-unwired` at line 1; documented in `lat.md/agent-readiness.md:99` | source-verified | resolved (not a defect) |

## Complete trace

- **Exposed:** `file_log_entry` and `get_records_status` have single registry entries; schema admits action/target/inspector.
- **Reachable:** filing requires a field/target and an inspector-relevant action; missing records surface as priced, recoverable dues.
- **Executed:** `file_log_entry` appends one deduplicated entry; `scheduler/index.ts:2077` appends `filedByAgent:false` entries for completed work orders; `executeCommand` has no live caller by design.
- **Effective:** `evaluationVerificationCheck` and `certificationRecordsComplete` consume the same persisted entries; machine and agent entries are distinct, so no double count.
- **Observable/recoverable:** `recordsDue` and alerts expose gaps with enabling tools; duplicate ids are refused non-destructively.
- **Settled/durable:** bounded entries (`assertOperationsLogState`), survive ticks/year boundary.
- **Repeatable/economical:** repeat filing is idempotent by id.
- No open finding; the two prior auto-log/night-audit findings are resolved (see README).
