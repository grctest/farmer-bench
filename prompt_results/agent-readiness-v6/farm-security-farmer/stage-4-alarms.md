# Stage 4 — Alarms (farm-security farmer)

## Stage verdict

**Functional.** Alarms are bounded, seeded-id, high-severity, paid to investigate and resolved once; the record cap fails safely and non-destructively.

## Scope

`raise_security_alarm` with `siteId` and `investigate_security_alarm` with `alarmId`/`alarm_id`; bounded records, seeded IDs, high-severity alerts, paid response, one-time resolution and cap recovery.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `raise_security_alarm` and `investigate_security_alarm`, operations domain, M/A/E in `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries:69,89` | source-verified |
| Provider schema / aliases | `siteId`/`site_id`, `alarmId`/`alarm_id` via `stringArgAny`; raise uses `context.seed` with fallback `'farmbench'` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | Delegate to `src/farmbench/engine/farm-security.ts#raiseSecurityAlarm` and `#investigateSecurityAlarm` | source-verified |
| Engine mutation | `uniform` seed draw; `uniqueNoticeId('ALARM-...')`; `MAX_SECURITY_ALARMS`; investigation flags `investigated:true` and posts 800 c | source-verified |
| Scheduler / Night caller | No Night mutation; alarms are synchronous | source-verified |
| Persisted state / invariants | `SecurityAlarmRecord` array; `assertSecurityState` requires unique ids | source-verified |
| Observation | `securityAlerts` filters uninvestigated alarms as `high` severity and merges into `observe-views.ts:1777` | source-verified |
| Ledger / NAV / scoring | Investigation posts `repairs`/`cash` through `postLedgerEntry` | source-verified |

## Positive path

Raising an alarm at a valid site appends a uniquely identified open alarm with a high-severity observation alert; investigating it charges 800 c, sets `investigated:true` and clears the alert.

## Negative / guard path

Unknown site → `UNKNOWN_SITE`; cap reached → `RECORD_CAP_EXCEEDED`; unknown id → `UNKNOWN_ID`; already investigated → `ALREADY_CONTAINED`; cash shortfall → `INSUFFICIENT_FUNDS`. Cap recovery requires investigating an alarm to free a slot.

## Citations

`src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries`, `src/farmbench/engine/farm-security.ts#raiseSecurityAlarm`, `src/farmbench/engine/farm-security.ts#investigateSecurityAlarm`, `src/farmbench/engine/farm-security.ts#securityAlerts`, `src/farmbench/core/ids.ts#uniqueNoticeId`, `src/farmbench/engine/state/invariants-extra.ts#assertSecurityState`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

No stage-specific defect was found in current source.
