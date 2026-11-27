# Stage 1: Orientation

## Verdict

**Partially functional.** manage_herd_work status exposes sessions, resistance, fridge state and efficacy; alerts come from a separate alert helper.

## Public surface and trace

- **Public tool / action:** manage_herd_work action=status (M/A/E), get_herd_status (*), get_welfare_report (*), track_condition
- **Exact schema / aliases:** action/verb alias; sessionId/session_id; track_condition mode=start|stop.
- **Registration & availability predicate:** herdWorkToolEntries (tools/registry/herd-work.ts:88), domain livestock, M/A/E; LIVESTOCK_ONLY_TOOLS includes manage_herd_work (registry.ts:707).
- **Handler:** status case (tools/registry/herd-work.ts:223-237) calls herdWorkFor, vaccineEfficacy, herdWorkAlerts.
- **Engine mutation:** None on status.
- **Scheduler / Night caller:** advanceHerdWorkNight (labor-system.ts:700).
- **Persisted state & invariants:** extendedSystems.herdWork sessions/fridge fields; herd.conditionScoreHistory.
- **Observation / alert:** herdWorkAlerts via observe-views.ts:2899; noticeEnablingTool for next session.
- **Ledger / NAV settlement:** No cash on read.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Single entry, alias action/verb (source-verified). |
| Reachable | Livestock domain required (source-verified). |
| Executed | Handler live (source-verified, not probed). |
| Effective | Status reflects persisted seam (source-verified). |
| Observable | Alerts expose next session (source-verified). |
| Settled | Read-only (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| status payload includes vaccineEfficacy and alert ids | source-verified | tools/registry/herd-work.ts:228-235 |
| herdWorkAlerts live observation caller | source-verified | observe-views.ts:2899 |
| manage_herd_work livestock-only gate | source-verified | tools/registry.ts:701-731 |

## Notes

No additional stage-specific notes.
