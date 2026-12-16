# Stage 2 - Booking (schedule a muster session)

Verdict: **Partially functional** - cash is charged with no activation path. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_herd_work action=schedule` in `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries`; `trim` aliases to `hoof_trim`; kinds are closed by `HERD_WORK_KINDS`. |
| Reachable | pass | Requires a herd, cash and a qualified stock operator for mutating actions. |
| Executed | pass | `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay` validates the day (1..365, not past), prunes completed sessions, allocates a unique id and appends a session.
| Effective | **partial** | The handler posts the session cost to `labor`/`cash` immediately, but the session is only a record: no work order is queued and no activation path is created. If the agent never runs `weigh`/`trim`/`drench` for it, the cash is sunk with no state benefit (HW-01). |
| Observable / recoverable | **partial** | The success payload is `{id}` only; caller `skill`/`operatorSkill` are silently ignored on success and echoed only on the operator rejection (HW-02). |
| Settled / durable | pass | Session and ledger persist; completed sessions are pruned (resolved HWD-05).
| Repeatable / economical | pass | Cap `MAX_HERD_SESSIONS` bounds active sessions.

## Trace

- Tool: `manage_herd_work {action:'schedule', herdId, kind, day?, operatorId?, skill?}`.
- Registration: `herdWorkToolEntries`.
- Handler: registry -> `scheduleHerdWorkDay`.
- Engine mutation: session record + ledger posting.
- Night caller: none (sessions run on explicit agent action).
- Persisted state/invariants: `herdWork.sessions`, bounded and pruned.
- Observation/alert: `herdWorkAlerts`.
- Ledger/NAV: `labor` debit / `cash` credit.
- Exact symbols: `scheduleHerdWorkDay`, `pruneCompletedHerdSessions`, `HERD_WORK_KINDS`, `MAX_HERD_SESSIONS`.

## Notes

HW-01 and HW-02 in findings-and-fixes.md.
