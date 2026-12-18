# Stage 2 — Booking (`manage_herd_work action=schedule`, `trim` → `hoof_trim`)

**Stage verdict: Partially functional.** The muster record, price, and due-day validation are live; booking posts cost but creates **no work order or activation path**, and the advertised schema cannot express `kind`/`day` (HWM-01, HWM-03). All claims are **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Status | Exact source symbol | Evidence class | Notes |
| --- | --- | --- | --- | --- |
| Exposed | Partial | `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` `case 'schedule'`; `#derivedFec` unrelated | source-verified | One registry entry; `kind in HERD_WORK_KINDS` validated in handler; `trim` aliased to `hoof_trim`; closed kinds `hoof_trim|weigh|drench` in `HERD_WORK_KINDS`. |
| Exposed (schema) | Fail | `src/farmbench/tools/registry.ts#mutationToolArgKeys`; `src/farmbench/providers/prompt.ts#CORE_TOOL_ARGUMENTS` | source-verified | `kind` and `day` dropped from provider schema; no conditional-required groups for `manage_herd_work` (HWM-03). |
| Reachable | Pass | `src/farmbench/tools/registry.ts#availableToolsForState`; `src/farmbench/engine/routine-husbandry.ts#stockOperatorQualified` | source-verified | Livestock domain + M/A/E phase; owner/empty operator exempt; named operator must be a rested stockperson. |
| Executed | Partial | `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay` | source-verified | `uniqueNoticeId` session id, cash check, `day` 1..365 and `day>=clock.day`, ledger post; **no `state.workOrders` mutation** (HWM-01). |
| Effective | Partial | same; `src/farmbench/engine/herd-work.ts#herdWorkCompletionGate` | source-verified | Persists a muster record only; completion requires a later explicit `weigh|trim|drench` call and passes due-day + phase-crew gate. |
| Observable and recoverable | Pass | `src/farmbench/engine/herd-work.ts#herdWorkAlerts`; `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Due sessions produce `herdwork:<id>` alerts with `enablingTool:'manage_herd_work'` and absolute `deadlineDay` (HWM-09 for ordinal basis). |
| Settled and durable | Pass | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `src/farmbench/engine/state/invariants-extra.ts#assertHerdWorkState` | source-verified | Balanced debit `labor` / credit `cash` of `profile.costCents`; cash recomputed from ledger; session id uniqueness and cap invariant-checked. |
| Repeatable and economical | Partial | `src/farmbench/engine/herd-work.ts#pruneCompletedHerdSessions` | source-verified | Completed sessions pruned on new booking (historical HWD-05 verified resolved); cost is charged at booking even if the session is never completed. |

## Complete trace

**Public tool/action and exact schema (source-verified).** `manage_herd_work` with `action|verb='schedule'`; handler reads `herdId|herd_id`, `kind` (with `trim`→`hoof_trim`), `day` via `numberArg(input,'day',state.clock.day)`. Closed kinds from `HERD_WORK_KINDS` = `hoof_trim` (3,000¢ / 4h), `weigh` (1,500¢ / 2h), `drench` (2,000¢ / 3h) — source-verified constants, not caller values. `MAX_HERD_SESSIONS=24`.

**Registration and availability predicate (source-verified).** Single entry at order 116.1, domain `livestock`, phase `M/A/E`; `TOOL_REGISTRY` uniqueness asserted; `availableToolsForState` + `LIVESTOCK_ONLY_TOOLS` gate; dispatcher phase/night/prerequisite gates.

**Handler (source-verified).** `case 'schedule'` normalizes `trim`, rejects unknown `kind` with `VALIDATION_ERROR`, defaults `day` to current day, calls `scheduleHerdWorkDay(state, herdId, kind, day, state.clock)`, returns `{id, costCents: profile.costCents}` on success (only `{id}` is exposed through the tool result) or `{herdId}` on failure.

**Engine mutation (source-verified).** `scheduleHerdWorkDay`: validates kind via `Object.hasOwn`, herd existence (`UNKNOWN_HERD`), active-session cap (`RECORD_CAP_EXCEEDED`), `pruneCompletedHerdSessions(current.sessions, 1)`, cash (`INSUFFICIENT_FUNDS`), `scheduledDay` finite/1..365/≥`clock.day` (`VALIDATION_ERROR`); creates `HerdWorkSession` with `id: uniqueNoticeId('HERDWORK-<year>-<herd>-<kind>-<n>', retainedSessions)`, `complete:false`; posts `postLedgerEntry(labor debit, cash credit)`; returns state with `sessions:[...retained,session]`, updated ledger and `cashCents: accountBalanceCents(ledger,'cash')`.

**Scheduler/Night caller (source-verified).** None for booking. `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` only advances the fridge; there is no Night pass that completes sessions. The only completion callers are the three explicit mutating actions in `herdWorkToolEntries`. This is the exact gap HWM-01 describes: a priced muster is a record, not a queued work order with `activate_work_order`.

**Persisted state and invariants (source-verified).** `HerdWorkState.sessions` in `extendedSystems.herdWork`; `assertHerdWorkState` enforces cap/unique ids/kind/cost/day. `finished` sessions carry `completedPhaseKey` used by `herdWorkPhaseHours`.

**Observation/alert (source-verified).** `herdWorkAlerts` returns events for active sessions whose absolute due ordinal ≤ now, with `deadlineDay` and `enablingTool:'manage_herd_work'`; observation publishes the same bounded session view.

**Ledger/NAV settlement (source-verified).** Cost posts once at booking via balanced `postLedgerEntry` (no onceKey; dispatcher idempotency covers same-call replay). `src/farmbench/engine/scoring.ts#computeNav` reads herd value separately; booking cost reduces cash immediately in `state.finance.cashCents`.

**Exact source symbols (source-verified).** `HERD_WORK_KINDS`, `MAX_HERD_SESSIONS`, `HerdWorkSession`, `scheduleHerdWorkDay`, `pruneCompletedHerdSessions`, `herdWorkCompletionGate`, `postLedgerEntry`, `accountBalanceCents`, `herdWorkAlerts`, `stockOperatorQualified`.

**Related findings.** HWM-01 (cost without work order), HWM-03 (schema/cheat-sheet), HWM-09 (deadline basis).
