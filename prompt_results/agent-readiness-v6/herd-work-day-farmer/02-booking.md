# 02 — Booking (`manage_herd_work action=schedule`)

**Post-remediation status (2026-12-31): Fully functional.** HWD-06 and HWD-11
are implemented and verified.

**Pre-remediation snapshot (2026-12-29): Functional.** Booking is registered, reachable, validated and
mutates state: it prices the muster, validates the herd, day and the 24-session
cap, mints a unique session id, and creates a **proposed `herd_work` work order**
with a documented `activate_work_order` path (old HW-01 resolved). The cost is
locked on the session and posted once **at completion**, not at booking.

Evidence snapshot: 2026-12-29, source-only. No runtime probe.

## Trace

| Trace field | Detail | Evidence |
|---|---|---|
| Public tool / action | `manage_herd_work action=schedule` (also `verb=schedule`), phase `M/A/E` → `tools/registry/herd-work.ts` | `source-verified` |
| Schema / aliases | `herdId`/`herd_id`, `kind` (enum `hoof_trim|weigh|drench|trim`), `task` (handler alias), `day` (int 1..365), plus `operatorId`/`operator_id` and echoed `skill` | `source-verified` |
| `trim` alias | Handler maps `rawKind === 'trim' ? 'hoof_trim' : rawKind` before validating against `HERD_WORK_KINDS` | `source-verified` |
| Kind prices | `HERD_WORK_KINDS`: `hoof_trim` 3,000 c / 4 h; `weigh` 1,500 c / 2 h; `drench` 2,000 c / 3 h (`engine/herd-work.ts#HERD_WORK_KINDS`) | `source-verified` |
| Operator gate | `MUTATING_HERD_WORK_ACTIONS` (`schedule|weigh|trim|hoof_trim|drench`) requires `stockOperatorQualified(state, operatorId)`; empty/owner passes, a named hired hand must be available and carry the `routine_husbandry` specialty, else `OPERATOR_NOT_QUALIFIED` with `enablingTool: 'manage_workforce'` | `source-verified` |
| Handler → engine | `scheduleHerdWorkDay(state, herdId, kind, day, clock)` (`engine/herd-work.ts#scheduleHerdWorkDay`) | `source-verified` |
| Validation order | unknown kind → `VALIDATION_ERROR`; unknown herd → `UNKNOWN_HERD`; ≥24 active sessions → `RECORD_CAP_EXCEEDED`; cash < cost → `INSUFFICIENT_FUNDS`; `scheduledDay` non-finite / <1 / >365 / < current day → `VALIDATION_ERROR` | `source-verified` |
| Session identity | `uniqueNoticeId('HERDWORK-<yearIndex>-<herdId>-<kind>-<retainedCount>', retainedSessions)`; duplicates receive a numeric suffix | `source-verified` |
| Pruning | `pruneCompletedHerdSessions(sessions, 1)` keeps the newest completed rows only when room is needed; active sessions are never dropped (old HWD-05 resolved) | `source-verified` |
| Scheduler order | Booking creates a `herd_work` work order (`operation: 'herd_work'`, `domain: 'livestock'`, `enterpriseId: herd.id`, `dueDay`/`dueYearIndex`, `effectData: { kind: 'herd_work', herdId, sessionId, herdWorkKind }`) anchored to the farm's first trafficable field (a work-order record is field-keyed; the session is the execution authority) | `source-verified` |
| Activation path | `data.activationPath: 'activate_work_order'`; `tools/registry-work-order-activation.ts` special-cases `operation === 'herd_work'` → `activateHerdWorkOrder(state, orderId, operatorId)` which queues then `activateManualWorkOrder`s the order (operator only, no machine; validates operator exists and is not busy: `NO_OPERATOR`/`OPERATOR_BUSY`) | `source-verified` |
| Scheduler Night behaviour | `engine/scheduler/index.ts` leaves `herd_work` orders untouched for the field scheduler (it neither pauses them for a missing machine nor progresses them); the session settles the order | `source-verified` |
| Booking mutation | Adds the session (with `workOrderId`) and the work order to state; **no ledger entry and no cash movement at booking** | `source-verified` |
| Settlement | `postHerdWorkSessionCost` posts debit `labor` / credit `cash` for `session.costCents` once-keyed `herdwork:<sessionId>` at completion; `finance.cashCents` re-derived from `accountBalanceCents(ledger,'cash')` | `source-verified` |
| Order settlement | `settleHerdWorkOrder` completes an active order (progress 100 %) or cancels a never-activated one with `herdwork_session_completed` | `source-verified` |
| Observation | Booking adds a `namedDeadlines` entry (`kind: 'herd_work'`, `enablingTool: 'manage_herd_work'`) and (once due) a `herdWorkAlerts` alert | `source-verified` |
| Invariants | `assertHerdWorkState` enforces the cap/uniqueness and that a session's `workOrderId` resolves to a `herd_work` order; `assertStateInvariants` also accepts a `herd_work` order bound to an operator with no machine | `source-verified` |
| Refusal rollback | Every refusal returns the original `state` unchanged | `source-verified` |
| Cost report on success | Booking returns `costCents` = the published price and `workOrderId` + `activationPath` | `source-verified` |

## Repeat / retry / boundary behaviour

- Booking is not idempotent — each accepted call books a new session (with a
  unique id) and a new proposed order. The dispatcher's same-round idempotency
  cache prevents a duplicate within one round.
- The cash check uses `state.finance.cashCents` at booking; the actual posting
  happens later at completion with no re-check, so a session can settle into
  negative cash (HWD-11).
- A booking that leaves a session never completed simply never charges the farm
  (intended: "an abandoned booking never charges").
- A `day` in the past is refused; a `day` beyond 365 is refused.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Exactly one registry entry | Yes | `source-verified` |
| Reachable on opening farm (M/A/E) | Yes | `source-verified` |
| Kind enum closed to `hoof_trim|weigh|drench` (`trim` aliased) | Yes | `source-verified` |
| Price matches `HERD_WORK_KINDS` | Yes (returned at booking; charged at completion) | `source-verified` |
| Due-day validation | Yes (rejects past / out-of-range) | `source-verified` |
| Session identity unique | Yes (`uniqueNoticeId`) | `source-verified` |
| Creates a scheduler work order | Yes — proposed `herd_work`, `activate_work_order` path | `source-verified` |
| Activation binds an operator without a machine | Yes | `source-verified` |
| Cost posts once | Yes (once-keyed at completion) | `source-verified` |
| Refusal non-destructive | Yes | `source-verified` |
| `task` alias usable as the only kind argument | No — conditional required demands `kind` (HWD-06) | `source-verified` |
| Cash re-checked at completion | No (HWD-11) | `source-verified` |
| Runtime path exercised | Not probed | — |

## Findings

HWD-06 (Low), HWD-11 (Low).
