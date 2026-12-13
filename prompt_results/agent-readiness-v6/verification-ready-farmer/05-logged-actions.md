# Stage 5 - Logged actions

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** Automatic work-order logging and bounded manual
filing coexist, and the verify path no longer trusts caller action strings
when state is supplied. But the log-coverage authority and the verification
authority disagree about unbound manual rows, and the 120-entry retention
makes old evidence disappear.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `file_log_entry` | order 99.1, `documents`, M/A/E | records entry | appends entry | - | `operationsLog` | - | - | `src/farmbench/tools/registry/records.ts:24-55` | source-verified |
| Exposed | `get_records_status` | order 99.2, readOnly, `*` | records entry | none | - | reads | coverage, entries, due | - | `records.ts:57-92` | source-verified |
| Executed | manual filing | - | `fileOperationsLog` | append | - | entry id `LOG-<year>-<day>-<n>` | - | - | `src/farmbench/engine/operations-log.ts:199-248` | source-verified |
| Executed | auto filing | - | `recordCompletedWorkOrder` | append once per order | scheduler completion | `workOrderId` bound | - | - | `operations-log.ts:92-165`; `scheduler/index.ts#runScheduler` (per finance-night) | source-verified |
| Executed | duplicate guard | - | `fileOperationsLog` | refuses | - | same `workOrderId` -> `ALREADY_FILED` | - | - | `operations-log.ts:220-222` | source-verified |
| Effective | actor binding | - | - | `actor` from order/owner, caller actor discarded | - | - | - | - | `operations-log.ts:210-219` | source-verified |
| Effective | coverage | - | `operationsLogCoverage` | none | - | last 120 recordable orders | `get_records_status` | clean-audit gate | `operations-log.ts:292-309` | source-verified |
| Effective | verify record check | - | `evaluateVerificationCheck` | finding | verify_field | bound ids only in state mode | `missing_record:<action>` | 5,000 c cap | `verification.ts:305-315`; `scheduler.ts:780-800` | source-verified |

## Trace

- `file_log_entry` reads `action`, `targetId`/`fieldId`, `note` and
  `workOrderId` (`records.ts:31-50`). The engine ignores the caller `actor`:
  an unbound entry is attributed to the owner, a bound entry to the order's
  operator (`operations-log.ts:210-219`).
- A bound entry must name an existing order whose operation equals the
  action, and only one entry per work order is allowed
  (`operations-log.ts:211-223`). Unbound entries may repeat the same action
  text with distinct ids.
- Completed recordable orders (`plant`, `spray`, `fertilize`, `harvest`,
  `till`) are auto-logged by the completion hook with their `workOrderId`
  (`operations-log.ts:92-165`).
- `loggedActionsFor` returns every entry's action including machine-filed
  ones (`operations-log.ts:168-172`); `loggedWorkOrderIdsFor` returns only
  bound ids (`operations-log.ts:175-187`).
- In `verify_field`, `state` is always passed, so `claimedRecorded` is
  disabled and a check needs `loggedWorkOrderIds` to contain the prior order
  id (`verification.ts:305-315`). A manual row without `workOrderId` cannot
  satisfy it. However `allDueRecords` accepts an unbound row when action and
  target match the completed order (`operations-log.ts:268-275`), and
  coverage is computed from that list (`operations-log.ts:292-309`).
- Retention is 120 entries, oldest dropped (`operations-log.ts:14, 80`).

## Findings

- **VR-06 (Medium).** Prior V-01 is partially closed: caller strings cannot satisfy a state-backed check, but an unbound manual row still clears the due-record alert and raises coverage, so `operationsLogCoveragePct` can be 100 while `verificationFieldsFor` still reports `missing_record`. Fix: make `allDueRecords` require the `workOrderId` binding used by verification, or make verification accept the same unbound evidence.
- **VR-13 (Low).** The 120-entry cap can evict an older order's auto record, so a later verify on it reports `missing_record` and prices a re-filing cost; the same verify call calls `withAutoRecordedWorkOrders` afterwards (`scheduler.ts:1094`), so the gap self-heals only for later checks.
