# Stage 6: Windows

## Verdict

**Partially functional.** Work windows run every Night for owner-only farms and gate spray/harvest/outdoor through assessWorkWindow; caching is default-enabled with next-day recovery.

## Public surface and trace

- **Public tool / action:** manage_work_windows action=read|enable (M/A/E); get_field_microclimate (*)
- **Exact schema / aliases:** enable/disable action; window statuses for smoke/lightning/trafficability.
- **Registration & availability predicate:** workWindowToolEntries (tools/registry/work-windows.ts).
- **Handler:** workWindowGate (work-windows.ts:183) via info-advice.ts:108.
- **Engine mutation:** workWindowForDay (:50), advanceWorkWindowNight (:104), assessWorkWindow (:122).
- **Scheduler / Night caller:** advanceWorkWindowNight (labor-system.ts:697) owner path.
- **Persisted state & invariants:** work-window state; alerts via workWindowAlerts (:221).
- **Observation / alert:** assessWorkWindow in field view (observe-views.ts:1435, :1911).
- **Ledger / NAV settlement:** No direct cash; lost windows affect output.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | One work-window entry (source-verified). |
| Reachable | Owner farm (source-verified). |
| Executed | Night caller live (source-verified). |
| Effective | Statuses gate operations (source-verified). |
| Observable | Alerts/field view (source-verified). |
| Settled | No cash (source-verified). |
| Repeatable | Next-day recovery by design (source-verified). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Night caller owner path | source-verified | labor-system.ts:697 |
| assessWorkWindow used by observation and gate | source-verified | observe-views.ts:1435; work-windows.ts:193 |
| Alerts wired into observation | source-verified | observe-views.ts:2893 |

## Notes

No additional stage-specific notes.
