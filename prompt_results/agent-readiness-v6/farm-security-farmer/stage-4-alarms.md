# Stage 4 — Alarms

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do `raise_security_alarm` (`siteId`) and `investigate_security_alarm` (`alarmId`) keep bounded records, seeded ids, high-severity alerts, paid response, one-time resolution and recovery at the cap?

## Trace

| Element | Value |
|---|---|
| Public tools | `raise_security_alarm`, `investigate_security_alarm` |
| Engine | `src/farmbench/engine/farm-security.ts#raiseSecurityAlarm` (323), `#investigateSecurityAlarm` (390), `#MAX_SECURITY_ALARMS` (12), investigation cost 800 cents |
| Ids | `nextSequenceAfter('ALARM', ...)` high-water, so pruning cannot reuse an id (F4 resolved)
| Cap | investigated records are pruned above 12, so raising after investigation succeeds
| Investigation effect | marks `alarm.investigated = true` and pays 800 cents; **no other state changes** (no control repair, no patrol refresh, no deterrence input)
| Persisted state | alarms
| Ledger/NAV | response cost posts
| Invariant | `assertSecurityState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective **fail** (investigation changes no risk or loss); Observable pass; Settled pass; Repeatable pass.

## Gap (FS-1)
Deterrence reads only cameras, controls and patrol recency. An investigated alarm has no effect on future theft, so the paid response is a pure cost.
