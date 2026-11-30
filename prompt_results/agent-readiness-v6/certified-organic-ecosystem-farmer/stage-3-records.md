# Stage 3 — Records and logbook

**Verdict:** Fully functional. Machine-filed entries from completed work orders are live; the command-driven helper is intentionally unwired and documented as such, so it is not an advertised loop.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Agent filing | `src/farmbench/tools/registry/records.ts#recordsToolEntries` (`file_log_entry`) | source-verified | pass |
| Due records / coverage | `src/farmbench/engine/operations-log.ts#recordsDue`, `#operationsLogCoverage` | source-verified | pass |
| Auto-recorded work orders | `operations-log.ts#withAutoRecordedWorkOrders`, `#loggedActionsFor` | source-verified | pass |
| Live auto-log caller | `engine/scheduler/index.ts:2090` (`recordCompletedWorkOrder`) | source-verified | pass (now-fixed) |
| Verification accepts filed actions | `engine/verification.ts#evaluateVerificationCheck` | source-verified | pass |
| `executeCommand` | `engine/commands.ts#executeCommand`, `@intentional-unwired` at `:1`; `lat.md/agent-readiness.md` | source + committed-artifact | resolved (not a defect) |

## Complete trace

- **Exposed:** `file_log_entry` and `get_records_status` have single entries; schema admits action/target/inspector.
- **Reachable:** filing requires a field/target and inspector-relevant action; missing records surface as priced, recoverable dues.
- **Executed:** `file_log_entry` appends one deduplicated entry; `scheduler/index.ts:2090` appends machine entries for completed work orders; `executeCommand` has no live caller by design.
- **Effective:** `evaluateVerificationCheck` and `certificationRecordsComplete` consume the same persisted entries; machine/agent entries are distinct, so no double count.
- **Observable/recoverable:** `recordsDue` and alerts expose gaps with enabling tools; duplicate ids refused non-destructively.
- **Settled/durable:** bounded entries (`assertOperationsLogState`), survive ticks/year boundary.
- **Repeatable/economical:** repeat filing is idempotent by id.
- No open finding; two prior wiring items resolved (see README).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`, `src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded`, `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Historical stage analysis above is retained; no runtime probe was run.
