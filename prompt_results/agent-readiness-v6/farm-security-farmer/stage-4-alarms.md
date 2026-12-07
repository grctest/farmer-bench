# Stage 4 - Alarms

Goal: trace `raise_security_alarm` and `investigate_security_alarm`; verify
bounded records, seeded IDs, high-severity alerts, paid response, one-time
resolution and recovery at the cap.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Two entries, phase `M/A/E`, operations (`registry/farm-security.ts:81-118`) |
| Reachable | Pass | Valid site; investigation needs cash |
| Executed | Pass | `raiseSecurityAlarm` (`farm-security.ts:312-376`), `investigateSecurityAlarm` (`:379-427`) |
| Effective | Pass | Cap pruning of investigated records frees slots (`:323-333`) |
| Observable/recoverable | Pass | Every open alarm is a high-severity alert (`:575-584`) |
| Settled/durable | Pass | `investigated` persists; one-time via `ALREADY_CONTAINED` (`:389`) |
| Repeatable/economical | Pass | `nextSequenceAfter('ALARM', ..., alarmSequence)` (`:341`) |

## Trace

- `raise_security_alarm`, `siteId`; seed from context (`registry:90-94`).
- `raiseSecurityAlarm`: at cap, only investigated alarms are dropped; if not
  enough investigated, `RECORD_CAP_EXCEEDED` (`:323-333`).
- Alarm id `ALARM-<seq>-<draw>` with a persisted `alarmSequence` (`:341-344`).
- `investigate_security_alarm`, `alarmId`; costs 800c (`:67`, `:390-400`);
  marks `investigated` (`:393-394`).
- Source symbols: `#raiseSecurityAlarm`, `#investigateSecurityAlarm`.
- Evidence class: source-verified.

## Notes

- The carried F4 is resolved in source: the cap now frees investigated
  records and ids use `nextSequenceAfter` plus a persisted sequence
  (`:341`). It is not re-reported as open.
- Raising an alarm is free, so an agent can create alerts at will, but the
  bounded cap and the paid investigation path keep it recoverable.
