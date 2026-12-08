# Stage 6 — Evidence

`record_chain_audit`, `get_chain_audit`, `verify_field`, and `file_log_entry`: verify
records are validated against real duties and completed work, missing evidence is priced
or surfaced, and audit credit reaches an actual outcome.

## Tools / symbols

- `src/farmbench/engine/chain-audit.ts#recordChainAudit`
- `src/farmbench/engine/verification.ts#evaluateVerificationCheck`,
  `#cleanAuditCreditCents`
- `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder`
- `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`
- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | chain-audit / verify tools registered | source-verified |
| Reachable | requires duties/work on record | source-verified |
| Executed | `recordChainAudit` validates against real duties | source-verified |
| Effective | clean-audit credit reaches `cleanAuditCreditCents` | source-verified |
| Observable | `get_chain_audit` shows status | source-verified |
| Settled/durable | records persisted; bounded | source-verified |
| Repeatable | unique ids | source-verified |

## Trace

- **Duty validation:** `recordChainAudit` checks duties from `lifecycle-chains.ts#allDuties`
  rather than accepting caller labels.
- **Missing evidence:** `evaluateVerificationCheck` surfaces missing records and prices
  rework; `cleanAuditCreditCents` converts a clean audit into a real credit consumed by
  scoring.
- **Ordinary completion logging:** `recordCompletedWorkOrder` is the operations-log backfill;
  `withAutoRecordedWorkOrders` wraps scheduler completion. Callers confirmed in the
  enhancement pass: `tools/registry/scheduler.ts:1118` and `engine/scheduler/index.ts:2343-2346`
  (source-verified). M-37-C is invalidated.

## Assessment

**Functional (source).** Audit credit reaches a real outcome and ordinary work completion is
auto-logged by live scheduler callers (`scheduler.ts:1118`, `scheduler/index.ts:2345`);
M-37-C was invalidated in the enhancement pass.
