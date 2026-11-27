# Stage 1: Orientation

## Verdict

**Partially functional.** Status and movement reads are live; herdDecisionProjection exposes next containment steps.

## Public surface and trace

- **Public tool / action:** get_herd_status (*), get_livestock_movements (*), manage_livestock action=inspect|standstill_status|standstill (M/A/E)
- **Exact schema / aliases:** livestockToolEntries single manage_livestock entry with action aliases; standstill_status/reportable_disease/disease_order/depopulate aliases in followups.
- **Registration & availability predicate:** livestockToolEntries (tools/livestock/livestock.ts:81); registry-livestock.ts dispatch to followups (registry-livestock.ts:279).
- **Handler:** manageLivestock (tools/livestock/registry-livestock.ts), manageLivestockFollowups (:76).
- **Engine mutation:** Reads disease quarantine, movements, treatments; standstill status from engine/livestock-reportable.ts.
- **Scheduler / Night caller:** advanceHerdDisease via advanceHerdForTick (livestock-tick.ts:896); advanceAnimalsSeir via livestock-detail-tick.ts:233.
- **Persisted state & invariants:** herd.disease, herd.movements, herd.treatments; programsState applications for standstill/depopulation markers.
- **Observation / alert:** herdDecisionProjection (observe-alerts.ts), noticeEnablingTool, namedDeadlines; EVASION_SPREAD notices.
- **Ledger / NAV settlement:** No mutation on read paths; computeNav values herds.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | One registry entry with action switch (source-verified). |
| Reachable | Livestock domain prerequisite (source-verified). |
| Executed | Dispatcher to handler (source-verified, not probed). |
| Effective | Reads reflect persisted disease/movement state (source-verified). |
| Observable | Decisions projected with enabling tools (source-verified). |
| Settled | Read-only (source-verified). |
| Repeatable | No probe (not probed). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| HERD_PATHOGENS closed set and advanceHerdDisease live | source-verified | engine/livestock-disease.ts:151; livestock-tick.ts:896 |
| Reportable set and 30-day standstill | source-verified | livestock-reportable.ts:17, :48, :81 |
| Advisory projection helpers are observation-only | source-verified | observe-alerts.ts herdDecisionProjection |

## Notes

No additional stage-specific notes.
