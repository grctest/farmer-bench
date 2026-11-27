# Stage 5: logged actions

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| file_log_entry semantics | file_log_entry | records.ts:20; domain documents; M/A/E | `fileOperationsLog` appends caller action/actor/target | n/a | operationsLog seam, cap 120, invariant | visible in get_records_status | n/a | operations-log.ts:176, registry/records.ts:20 | source-verified |
| Automatic work-order logging | n/a | `withAutoRecordedWorkOrders` wraps scheduler tools | `autoLoggedEntries` inside operations-log.ts | called from registry/scheduler.ts | same operationsLog seam | n/a | n/a | operations-log.ts:119,136 | source-verified |
| Machine-filed records satisfy checks | verify_field | `loggedActions` from raw action strings | `loggedActions.includes(requiredRecord)` | scheduler | n/a | n/a | priced missing record if absent | verification.ts:284, scheduler.ts:728 | source-verified |
| Bounded retention | file_log_entry | n/a | Oldest entries evicted at 120 | n/a | `assertOperationsLogState` | coverage pct | n/a | operations-log.ts, invariants-extra.ts:1750 | source-verified |

## Complete source trace

The seam is real and bounded, but the trust boundary is weak: `file_log_entry` does not bind an entry to the work it claims, and verification compares raw strings by membership (V-01). `lat.md/compliance-trade.md` describes `executeCommand` as an automatic non-agent producer, but `lat.md/agent-readiness.md:99` says it is intentionally unwired — the current source has no such call, recorded as V-03.

## Stage findings

- V-01: forged action strings satisfy record checks; V-03: command auto-log is absent.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
