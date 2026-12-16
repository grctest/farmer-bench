# Stage 2 - Complaint

Verdict: **Fully functional**.

Goal: `recordNeighbourComplaint` writes one state-bound complaint with a unique id and a standing consequence.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Engine | `recordNeighbourComplaint` (`src/farmbench/engine/community.ts:788`); legacy alias `recordComplaint` (`:1183`) | source-verified |
| Unique id | `complaintRecordId({neighbourId, kind, magnitude, day, yearIndex, source, recordKey})`; an existing identical id returns the state unchanged (`:818`) | source-verified |
| Standing consequence | `complaintStandingDelta(kind, magnitude)` applied through `adjustNeighbourStanding` (`:828`), mirrored into reputation (`mirrorNeighbourReputation`) | source-verified |
| Bounded records | `neighbourComplaintRecords` sliced to `MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR` (`:846-849`) | source-verified |
| Live callers | spray path (`crop-interventions.ts` -> `community.ts:1126`), apiary (`bees.ts:1930`), livestock husbandry (`livestock-husbandry.ts:1707`), `file_complaint` tool (`community.ts:1659`), flood/other Night paths (`community.ts:1402,1556,1676,1712`) | source-verified |
| Persisted state | `ComplaintRecord` on the neighbour seam (`:592`), consumed by `consumeComplaintRecord` (`:671`) | source-verified |
| Invariants | neighbour records bounded and validated by `src/farmbench/engine/state/invariants-community.ts` | source-verified |
| Observation | `communityAlerts` (`src/farmbench/engine/community.ts`) names `respond_to_complaint` as mitigation | source-verified |

## Gate results

All applicable gates pass: one persisted record per event, a real standing delta, a bounded history, and an agent-visible alert with an enabling tool.

No findings at this stage.
