# 3 — Patrol and alarm

**Stage verdict: Partially functional.**

Patrols post their documented cash cost and refresh a real seven-day deterrence window that the theft path consumes. Alarms mutate bounded, investigable records and a Night community effect, but they are not connected to the theft loss path at all (`F-S7`).

## Evidence matrix

| Gate | Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| Patrol exposed/reachable | `run_security_patrol` | `farmSecurityToolEntries` (order 96.2) | — | — | — | — | `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` | source-verified |
| Patrol executed | same | `runSecurityPatrol` | writes `patrols[siteId]` + `lastPatrolYearIndex`/`lastPatrolDay` | consumption by `theftNight` → `theftDeterrenceFactor` | `patrolDaysRemaining` | debits `repairs`, credits `cash` for 1,200c | `src/farmbench/engine/farm-security.ts#runSecurityPatrol` | source-verified |
| Patrol settle | same | `paySecurity` | state copy | — | — | one balanced entry; NAV cash falls 1,200c | `farm-security.ts#paySecurity` | source-verified |
| Alarm exposed | `raise_security_alarm` | `farmSecurityToolEntries` (order 96.3) | — | — | — | — | `registry/farm-security.ts#farmSecurityToolEntries` | source-verified |
| Alarm executed | same | `raiseSecurityAlarm` | appends bounded `SecurityAlarmRecord` (`investigated: false`) with sequence id; evicts oldest investigated when at 12 | `communityComplaintsNight` → `applySecurityNightComplaints` | `securityAlerts` + `observation.alerts` | none (cost 0) | `src/farmbench/engine/farm-security.ts#raiseSecurityAlarm` | source-verified |
| Investigate executed | `investigate_security_alarm` | `investigateSecurityAlarm` | sets `investigated: true` | same community pass (standing credit) | alert clears; `openAlarms` falls | debits `repairs`, credits `cash` for 800c | `src/farmbench/engine/farm-security.ts#investigateSecurityAlarm` | source-verified |
| Stale alarm rejection | same | `investigateSecurityAlarm` | none | — | `ALREADY_CONTAINED`; unknown id → `UNKNOWN_ID` | none | `investigateSecurityAlarm` | source-verified |
| Alarm → theft loss | — | — | — | `theftNight` reads only `theftDeterrenceFactor` | — | none | `src/farmbench/engine/finance/transfers-night.ts#theftNight` | source-verified (absence) |

## Trace

1. **Patrol.** `run_security_patrol` validates the site (`yard`, a structure, a field or a parcel), checks `cashCents ≥ 1,200`, posts `repairs` debit / `cash` credit, and stamps both `patrols[siteId]` and the farm-wide `lastPatrolYearIndex`/`lastPatrolDay`. `theftDeterrenceBreakdown` multiplies in `0.9` when the stamp is within 7 days. The patrol has no record cap.
2. **Alarm.** `raise_security_alarm` validates the site only, caps the retained list at 12 (evicting investigated alarms, refusing `RECORD_CAP_EXCEEDED` when only open alarms remain), and derives a deterministic id from `nextSequenceAfter('ALARM', ...)` plus a seeded `uniform(...)` draw. It posts no ledger entry (`costCents: 0`).
3. **Investigate.** `investigate_security_alarm` looks the id up, refuses `UNKNOWN_ID`, `ALREADY_CONTAINED` and `INSUFFICIENT_FUNDS`, marks the record investigated, and posts the 800c `repairs`/`cash` entry.
4. **Night.** `communityComplaintsNight` (`src/farmbench/engine/community.ts#applySecurityNightComplaints`) applies a bounded trespass-complaint standing penalty for an open alarm and a standing credit for an investigated one, throttled to one notice per 7 days.
5. **Loss path.** `theftNight` never reads `security.alarms`; it reads only `theftDeterrenceFactor`. No alarm state changes the theft probability, the base loss, the deterrence factor, or the settlement.

## Gate results

- **Executed — yes.** Patrol and alarm each mutate state once per action; patrol cost and investigation cost are live.
- **Observable — yes.** Open alarms surface through `securityAlerts` (severity `high`, `enablingTool: investigate_security_alarm`) and `securityStatusView.openAlarms`.
- **Recoverable — yes.** `ALREADY_CONTAINED` rejects a stale investigation; `RECORD_CAP_EXCEEDED` bounds the alarm list.
- **Effective — no (alarm).** Raising or investigating an alarm has no effect on realised theft loss. It only records state and neighbour standing. The prompt names "an alarm with no loss path" as a finding; that is `F-S7`.
- **Caveats.** A repeated patrol on the same day charges 1,200c again but rewrites the same stamp (no once-key); a patrol at any one site sets the farm-wide `lastPatrolDay` that `theftNight` reads (`F-S8`).

## Findings

- **F-S7 (Medium)** — alarm events have no loss/deterrence path.
- **F-S8 (Medium)** — patrol recency is farm-wide on the theft path, so spatial patrol placement and per-site controls are not actually distinguished.

## Regression scenarios

- **Positive:** after a patrol at `yard`, `theftDeterrenceFactor` is `0.9×` its prior value for 7 days and returns to baseline on day 8; `theftNight` pays the lower loss on the same event.
- **Negative:** calling `investigate_security_alarm` twice returns `ALREADY_CONTAINED` on the second call and posts no second 800c entry. After `F-S7` is fixed, an open alarm followed by a theft event must show a different loss than the same event with no alarm.
