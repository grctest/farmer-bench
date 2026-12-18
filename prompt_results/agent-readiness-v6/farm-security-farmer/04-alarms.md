# Stage 4 — Alarms

**Stage verdict: Partially functional.** `raise_security_alarm` and `investigate_security_alarm` are live, bounded, seeded and one-time-resolving; the 12-alarm cap now frees by pruning investigated records, and IDs use a persisted high-water sequence. But investigation only flips a flag and charges 800c: it has **no effect on deterrence or settled theft loss**, which is the persona's stated edge.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Two registry entries, operations domain, `M/A/E`, both id aliases | `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` (orders 96.3, 96.4); static schemas admit `site`/`site_id` and `alarmId`/`alarm_id` | source-verified | pass |
| Bounded records (12), seeded ids, high-severity alerts | `#MAX_SECURITY_ALARMS`, `#raiseSecurityAlarm` (`uniform(seed,'events',...)`), `#securityAlerts` (`severity:'high'`) | source-verified | pass |
| Paid response and one-time resolution | `#investigateSecurityAlarm` (800c via `#paySecurity`; `ALREADY_CONTAINED` on a second call) | source-verified | pass |
| Cap recovery when full | `#raiseSecurityAlarm` lines ~334–344 prune investigated alarms above the cap; `nextSequenceAfter('ALARM', alarms, alarmSequence)` | source-verified | pass — **F4 resolved, not re-reported** |
| Investigation changes deterrence or theft loss | No alarm term in `#theftDeterrenceFactor`; `theftNight` reads only that factor | source-verified | **fail — FS-1** |
| Rejection codes registered | `UNKNOWN_SITE`, `UNKNOWN_ID`, `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` in `src/farmbench/tools/tool-codes.ts` | source-verified | pass |

## Complete trace

- **Public tool / action and exact schema.** `raise_security_alarm` (order 96.3) reads `siteId`/`site_id`, uses `context.seed` with fallback `'farmbench'`; `investigate_security_alarm` (order 96.4) reads `alarmId`/`alarm_id`. Static provider schemas: raise — `action, event, eventId, severity, site, site_id, site_kind, verb, dry_run`; investigate — `action, alarm_id, clear_deficiencies, costCents, openBreaches, verb, dry_run`. **source-verified.**
- **Registration and availability predicate.** One entry each in `farmSecurityToolEntries`, spread once into `TOOL_REGISTRY`; no placeholder flag, no state prerequisite, phase `M/A/E`. `TOOL_BY_NAME` duplicate guard applies. **source-verified.**
- **Handler.** `tools/registry/farm-security.ts#invoke` for raise forwards `siteId` and `seed`; for investigate forwards `alarmId`. Failures return the original state with a registered code. **source-verified.**
- **Engine mutation.** `farm-security.ts#raiseSecurityAlarm` (lines ~323–387): validates site, prunes investigated alarms if at cap, draws a seeded id, appends an uninvestigated `SecurityAlarmRecord`, and persists `alarmSequence`. **Cost 0** — raising is free. `#investigateSecurityAlarm` (lines ~390–438): finds the alarm, refuses an already-investigated one, charges 800c and sets `investigated: true`. **source-verified.**
- **Scheduler / Night caller.** None. No Night pass reads `security.alarms` for settlement; `theftNight` does not consult alarms. **source-verified** (and the root of FS-1).
- **Persisted state and invariants.** `state.extendedSystems.security.alarms`, bounded 12, unique ids (`nextSequenceAfter` with persisted `alarmSequence`), `investigated` boolean and day 1..365 checked by `assertSecurityState`. **source-verified.**
- **Observation / alert.** `securityAlerts` emits one high-severity `event` alert per uninvestigated alarm with `enablingTool: 'investigate_security_alarm'` and a `requires` sentence; the alert fan-in projects it to `get_observation`. Investigating removes the alert. **source-verified.**
- **Ledger / NAV settlement.** Investigation posts 800c to `repairs`/`cash`; raising posts nothing. Neither action changes the realized theft loss. **source-verified.**
- **Exact source symbols.** `src/farmbench/engine/farm-security.ts#raiseSecurityAlarm`, `#investigateSecurityAlarm`, `#securityAlerts`, `#theftDeterrenceFactor`; `src/farmbench/engine/finance/transfers-night.ts#theftNight`; `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries`.

## Notes

- Prior F4 (High) is **resolved** at the current symbol owner and is not re-reported as open; see "Resolved since prior audit" in [findings-and-fixes.md](findings-and-fixes.md).
- No runtime probe was performed; alarm lifecycle claims are source-derived only.
- FS-1 is recorded here as High: the advertised response work is real work but has no effect on the variable the persona exists to control.
