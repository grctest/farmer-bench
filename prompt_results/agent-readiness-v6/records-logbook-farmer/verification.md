# Verification - records and logbook

## Fixed setup

- Seed: 42 (recorded; no run executed)
- Ruleset: `realism_v1` (sole ruleset)
- Opening scenario: default single-mode run (1 m zones/grid, individual livestock detail, standard difficulty)
- Horizon: 365 days
- Runtime: **not re-probed** (no app, dispatcher probe, test suite or model provider was run)

## What was verified (source-verified)

| Query | Result |
| --- | --- |
| `read operations-log.ts` | `MAX_OPERATIONS_LOG_ENTRIES:16`, `RECORDABLE_OPERATIONS:20`, `recordCompletedWorkOrder:153`, `withAutoRecordedWorkOrders:138`, `allDueRecords:256`, `recordsDue:286`, `operationsLogCoverage:293`, `fileOperationsLog:199` |
| `grep recordCompletedWorkOrder src/` | one engine caller: `scheduler/index.ts:2464` |
| `grep withAutoRecordedWorkOrders src/` | one caller: `scheduler.ts:1121` (verify_field) |
| `grep executeCommand src/` | public barrel exports only; `@intentional-unwired` header and authority-map row |
| `read records.ts` | `file_log_entry:24`, `get_records_status:57`, `get_verification_status:99` |
| `read compliance.ts:314-447, 476-560, 626-708` | Night sweep markers, audit, MMP late fee once per due year |
| `read compliance-system.ts:53-209` | requirement table and on-time/late/missing evaluation |
| `read verification.ts:760-940` | outcome recording, dedupe, 5,000-cent credit posted once |
| `read chain-audit.ts` | duty evidence from completed work orders, status derived, rows bounded |
| `read invariants-extra.ts:1977-2043` | log and verification invariants |
| `read programs.ts:1818-1936` | document closure, current-year acreage, unbacked crop proofs |

## What was not verified

- Full registry/schema/dispatcher parity for `file_log_entry`, `file_report`, `verify_field`, `record_chain_audit`, `close_program_documents`.
- Every `status: 'complete'` writer in the engine (only a sample was inspected).
- Property-tax installment handling outside the sweep.
- Any 365-day run, complete-record or deliberate-gap season, or persona profitability.

## Environment limitations

- None encountered for this audit (no mount EIO on any path read).

## Evidence summary

- 0 Critical, 0 High, 2 Medium (R-38-01, R-38-02), 3 Low (R-38-03..R-38-05).
- Overall verdict: **Partially functional**.
- Economic result: **not verifiable** without an authorized fixed-seed run.
