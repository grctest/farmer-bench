# 04 — Alarms

Goal: raise a bounded alarm, see a high-severity alert, pay for one investigation, clear the alert once, and recover when the cap is reached.

**Post-remediation status (2026-12-31): Functional.** Open alarms at the theft site now raise the deterrence factor (`OPEN_ALARM_UPLIFT`) and paid investigation restores it (FS-1); `theftNight` raises an engine alarm at the theft site.

**Original stage verdict (pre-remediation, 2026-12-29): Partially functional.** Recording, alerts, one-time investigation, bounded cap recovery and seeded ids all work; the investigation had **no effect on deterrence or theft loss** (FS-1), and no engine source raised alarms.

## Trace

### `raise_security_alarm`

| Element | Value |
|---|---|
| Tool | order 96.3, domain `operations`, phase `M/A/E`, `readOnly` false |
| Handler | inline → `raiseSecurityAlarm(state, siteId, state.clock, seed)` |
| Engine | `src/farmbench/engine/farm-security.ts#raiseSecurityAlarm` (line 323) |
| Schema | `site`/`site_id`/`site_kind` + `action` + common keys; `siteId`/`site_id` accepted |
| Validation | `isValidSecuritySite` → `UNKNOWN_SITE` |
| Cap | `MAX_SECURITY_ALARMS = 12` (67). At the cap, investigated records up to `excess` are pruned; if none can be pruned → `RECORD_CAP_EXCEEDED` (non-destructive) |
| ID | `ALARM-<seq padded 3>-<draw>`; `seq = nextSequenceAfter('ALARM', alarms, alarmSequence)` — monotonic `alarmSequence` persists, so pruning cannot recycle an id |
| Seed | `uniform(seed, 'events', clock.day, 'alarm:<site>:<year>', 0)` — deterministic per day/site/year |
| Cost | 0 |
| Persisted | `security.alarms[]` (`{id, siteId, yearIndex, day, investigated:false}`) and `security.alarmSequence` |

### `investigate_security_alarm`

| Element | Value |
|---|---|
| Tool | order 96.4, domain `operations`, phase `M/A/E` |
| Schema | `alarm_id` (accepted as `alarmId` at dispatch) |
| Handler | inline → `investigateSecurityAlarm(state, alarmId, state.clock)` |
| Engine | `src/farmbench/engine/farm-security.ts#investigateSecurityAlarm` (line 390) |
| Validation | unknown → `UNKNOWN_ID`; already investigated → `ALREADY_CONTAINED`; cash < 800 → `INSUFFICIENT_FUNDS` |
| Cost | `INVESTIGATION_COST_CENTS = 800` (74), repairs debit / cash credit |
| Effect | flips `investigated: true`; removes the `security:<id>` alert; also a community standing credit (`community.ts#applySecurityAlarmInvestigationEffect`) |

### Alerts and observation

- `securityAlerts(state)` (line 631): each uninvestigated alarm → `{ kind:'event', severity:'high', requires:'investigate_security_alarm to clear the alarm', enablingTool:'investigate_security_alarm' }`; failed fence/gate → medium alert with `repair_infrastructure_asset`.
- Merged into observation `alerts` at `observe-views.ts:7615`; the high-severity flag and enabling tool satisfy the "observable and recoverable" gate for the alert itself.
- `securityStatusView.alarms` and `openAlarms` also expose the records.

### Prior fix verification

- **F4 (prior, High) — resolved.** At the cap, `raiseSecurityAlarm` now filters `investigated` records and drops `excess` of them before appending; `nextSequenceAfter` with persisted `alarmSequence` prevents id reuse. Source-verified in `farm-security.ts:329-352`.

## Defects

- **FS-1 (High):** `theftDeterrenceBreakdown` never reads `security.alarms`; `theftNight` never reads them either. Investigated or open alarms change neither the deterrence factor nor the loss. The alarm loop therefore has no effect on the persona's stated edge (losses collapse only via controls/camera/patrol). Alarms are also **agent-raised only** — no Night/event caller ever creates one, so the "answer every alarm" motif is a self-generated, paid no-op (cost 800c) apart from clearing its own alert.
- Not a defect: `RECORD_CAP_EXCEEDED` at a full cap of uninvestigated alarms is specific and non-destructive.

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Exposed | pass | both tools registered once, phase `M/A/E`, schemas admit `site_id`/`alarm_id` |
| Reachable | pass | no predicate; `raise` free, `investigate` 800c |
| Executed | pass | validation → handler → engine mutation + ledger (investigate) |
| Effective | **fail** | investigation has no effect on deterrence or theft loss (FS-1); no seeded alarm source |
| Observable | pass | high-severity alert + `openAlarms` + enabling tool |
| Settled/durable | pass | investigated flag persists; cap prunes investigated records only |
| Repeatable | pass | `ALREADY_CONTAINED` on re-investigation; cap recovery works after investigating |
| Economical | **fail** | investigation pays 800c for zero loss reduction |

Evidence class: **source-verified**.
