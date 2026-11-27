# Stage 1: Orientation

## Verdict

**Partially functional.** Field status, drainage risk and microclimate reads expose trafficability, reason, texture, WFPS, compaction and tile condition.

## Public surface and trace

- **Public tool / action:** get_field_status (*), get_drainage_risk (*), get_field_microclimate (*)
- **Exact schema / aliases:** fieldId aliases; read-only.
- **Registration & availability predicate:** fieldWorkToolEntries, schedulerToolEntries, observabilityToolEntries, infrastructureToolEntries, workWindowToolEntries.
- **Handler:** observe-views.ts:1761 trafficabilityReason, :1820 drainage coefficient, :1849-1858 soil hydraulics, :1435 work window.
- **Engine mutation:** None.
- **Scheduler / Night caller:** advanceWorkWindowNight (labor-system.ts:697).
- **Persisted state & invariants:** field.soil, field.drainage, work-window state.
- **Observation / alert:** fieldDecisionProjection and workWindowAlerts (observe-views.ts:2893).
- **Ledger / NAV settlement:** No cash.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Multiple read tools (source-verified). |
| Reachable | Field state (source-verified). |
| Executed | Handlers live (source-verified). |
| Effective | Same gate in observation and scheduler for main paths (source-verified). |
| Observable | Reason named (source-verified). |
| Settled | Read-only (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| isTrafficable single authority | source-verified | soil.ts:630-631 |
| Dynamic WFPS and water-filled-pore thresholds in soil.ts | source-verified | soil.ts:190-207, :462-475 |
| Observation exposes hydraulic conductivity/infiltration | source-verified | observe-views.ts:1849-1858 |

## Notes

No additional stage-specific notes.
