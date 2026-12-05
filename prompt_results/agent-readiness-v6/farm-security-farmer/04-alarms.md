# Stage 4 — Alarms (79)

| Dimension | Evidence (source-verified) |
|---|---|
| Tool/schema | `raise_security_alarm` (registry `:81-100`, seed from context), `investigate_security_alarm` (`:101-118`, `alarmId/alarm_id`) |
| Registration | orders 96.3/96.4, one each |
| Handler | raise: `raiseSecurityAlarm` (`farm-security.ts:312-376`); investigate: `investigateSecurityAlarm` (`:379-427`) |
| Mutation | raise: site valid; at cap 12 prunes oldest **investigated** records, else `RECORD_CAP_EXCEEDED` (`:323-333`); id `ALARM-<seq>-<draw>` via `nextSequenceAfter('ALARM', alarms, alarmSequence)` (`:341-344`) — monotone even after pruning. Investigate: unknown `UNKNOWN_ID`, already `ALREADY_CONTAINED`, cash 800, marks investigated, posts repairs/cash (`:388-400`) |
| Night caller | none; alarms are agent/response-driven (theft events are separate, stage 6) |
| State/invariants | bounded 12; unique ids asserted (`invariants-extra.ts:1684-1711`) |
| Observation | `securityAlerts`: uninvestigated → severity `high`, `enablingTool: investigate_security_alarm` (`:575-584`), projected in observation (`observe-views.ts:3392`) |
| Ledger | raise free (0c); investigate 800c |
| File:symbol | `engine/farm-security.ts#raiseSecurityAlarm`, `#investigateSecurityAlarm`, `#securityAlerts` |
| Verdict | Functional. Prompt F4 confirmed resolved in current source (prune + sequenced ids). Recovery at cap: investigating one open alarm frees a slot (alert names the tool). |

Note: raised alarms do not themselves change `theftDeterrenceFactor` — they are a response-work loop, not a deterrence input. That matches the persona (raise/investigate) but means alarm spend buys no loss reduction in source.
