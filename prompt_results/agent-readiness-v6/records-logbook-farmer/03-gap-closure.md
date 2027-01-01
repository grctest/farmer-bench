# 03 Gap closure

Question: are completed recordable work orders compared with filed entries, and
which completion paths actually backfill records?

## Source facts (current tree)

| Symbol | Role | Live caller(s) |
|---|---|---|
| `src/farmbench/engine/operations-log.ts#allDueRecords` | completed recordable orders with no bound entry | internal to `recordsDue`/`operationsLogCoverage` |
| `#recordsDue` | capped due list (12) | `recordsToolEntries` (`get_records_status`) and `operationsLogAlerts` |
| `#operationsLogCoverage` | 0..100 coverage over the last 120 recordable orders | `get_records_status`, `verificationFieldsFor`, `stewardshipSignals` |
| `#operationsLogAlerts` | observation alert rows for gaps | `observe-views.ts` (alert fan-in) |
| `#recordCompletedWorkOrder` | machine-filed completion hook | `src/farmbench/engine/scheduler/index.ts` (loop over `result.progressed`) |
| `#withAutoRecordedWorkOrders` | materialise derived entries from work-order truth | `src/farmbench/tools/registry/scheduler.ts` (`verify_field`) |
| `#autoLoggedEntries` | pure derivation of missing machine entries | `withAutoRecordedWorkOrders`, tests |
| `src/farmbench/engine/commands.ts#executeCommand` | arbitrary caller effect plan; marked `@intentional-unwired` | none (dead by design) |

## Matching rule

`allDueRecords` only treats an order as recorded when a retained entry satisfies
both `entry.workOrderId === order.id` **and**
`entry.action === order.operation`. A single entry therefore clears exactly one
work order. The prior audit note's open item **M-38-1** ("allDueRecords matches
by action/targetId only, so one log entry can clear several work orders") does
**not** describe the current source: the match is bound by work-order id.
Status: **closed in source** (still worth a regression test, provided below).

Coverage arithmetic: `operationsLogCoverage` takes the last 120 completed
recordable orders, counts how many of those appear in `allDueRecords`, and
returns `round((n - due) / n * 100)`; 0 recordable → 100.

## Completion paths

1. **Scheduler completion (the ordinary path).**
   `scheduler/index.ts` calls `recordCompletedWorkOrder(next, progressed.order)`
   for every order whose status became `complete` during `runScheduler`. The
   hook writes a machine entry (`filedByAgent: false`, `actor: 'owner'`,
   `action: order.operation`, `targetId: order.fieldId`, `workOrderId: order.id`,
   id `LOG-<completionYear>-<completionDay>-<orderId>`), dated at
   `order.lastProgressTick ?? order.createdTick`. It is idempotent: an existing
   bound entry no longer writes another.
2. **`verify_field` backfill.** After `evaluateVerificationCheck` has already run
   and priced any `missing_record:` finding, `verify_field` calls
   `withAutoRecordedWorkOrders(next)`. That materialises entries for any
   completed recordable order that lacks one (e.g. a legacy/fixture state that
   bypassed the scheduler hook). Because the backfill happens *after*
   evaluation, a state that somehow reached verification without an entry is
   priced for the gap and then silently filled — the same-day re-check is
   returned as `duplicate: true` and cannot reverse the finding.
3. **`executeCommand`.** Not a live caller of record emission for any engine
   tick or tool; the module carries an `@intentional-unwired` banner. It is not
   a gap-closure path.
4. **Herbarium path.** `herd-work.ts` completes some non-recordable orders
   (`check_brooder` etc.); those operations are not in `RECORDABLE_OPERATIONS`,
   so they never create a due record.

## Consequence for the persona

Because path (1) always runs, `recordsDue(state)` is empty and
`operationsLogCoverage(state)` is 100 after any ordinary scheduler pass. The
"records-and-logbook farmer" who commits to filing a log entry for every
recordable action therefore produces **no coverage change** and **no priced
effect**. Observation alerts for gaps never fire. The evidence-first edge the
prompt tests (filing entries, closing coverage gaps) is automated by the engine.

The one path where a manual entry has a semantic effect is ecosystem-credit
practice evidence (`filedByAgent: true` is required by
`evaluatePracticeEvidence`), which is outside this persona's defined scope of
operations-log coverage (see [07-profit.md](07-profit.md)).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed: helpers exported | `allDueRecords` (private), `recordsDue`, `operationsLogCoverage`, `recordCompletedWorkOrder`, `withAutoRecordedWorkOrders` | source-verified |
| Executed: scheduler hook is live | `scheduler/index.ts` loop calls `recordCompletedWorkOrder` for `progressed.order.status === 'complete'` | source-verified |
| Executed: verify backfill is live | `scheduler.ts` `verify_field` calls `withAutoRecordedWorkOrders` after evaluation | source-verified |
| Executed: `executeCommand` has no live caller | `@intentional-unwired` header; no call sites under `src/` | source-verified |
| Effective: one entry cannot clear multiple orders | `allDueRecords` checks `workOrderId` + `action` | source-verified |
| Effective: coverage reaches 100 automatically | scheduler path + `operationsLogCoverage` arithmetic | source-verified |
| Observable: gap alerts | `operationsLogAlerts` → observation fan-in | source-verified |
| Recoverable: verify backfill ordering | backfill after evaluation; same-day duplicate blocks re-check | source-verified |
| Runtime behaviour | not re-probed | — |

## Regression scenarios (proposed)

- **Positive (M-38-1 closure):** state with two completed `plant` orders on the
  same field, one entry bound to `WO-1` with action `plant`. Expect
  `recordsDue` to contain `WO-2` only and coverage = 50.
- **Negative (no double-clear):** bound entry to `WO-1` with a mismatched action
  (`spray`) must not clear `WO-1`'s plant record; coverage stays 0.
- **Positive (auto-fill):** scheduler completes a `plant` order → one
  `filedByAgent:false` entry with `workOrderId`; `recordsDue` empty; coverage 100.
- **Negative (no duplicate on re-completion):** running `recordCompletedWorkOrder`
  twice on the same order leaves one entry.

## Stage verdict

**Fully functional technically, but economically inert for this persona.**
Scheduler auto-filing makes manual logbook entry redundant for coverage; the
unresolved prior finding M-38-1 is closed in source.

---

**Post-remediation (2026-12-31):** F-38-9 verified with a regression test (a bound entry clears only its own work order). Current tree also matches an unbound entry by action+target on the same field (pre-existing w4 contract); bound entries remain one-order-per-entry.
