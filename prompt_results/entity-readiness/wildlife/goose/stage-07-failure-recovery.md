# Stage 7 - Failure modes and recovery

Question: are out-of-season sightings, stale observations, the control cap, insufficient cash, habituation and duplicates each rejected specifically, non-destructively and recoverably?

## Evidence matrix

| Case | Behaviour | Evidence | Class | Result |
|---|---|---|---|---|
| Out-of-season / bare field scout | all-zero draw on an unseamed field returns unchanged state, but the tool still charges the fee and returns `seamActive: true`, `damageModelActivated: true` | `src/farmbench/engine/wildlife.ts:804-809`; `src/farmbench/tools/registry/wildlife.ts:47-59,66-107` | source-verified | **fail** (WLD-goose-H1) |
| Stale observation | status reports `stale: true`, pressure null, age and confidence; damage continues from hidden pressure | `wildlife.ts:594-630,506-532`; `registry/wildlife.ts:180-198` | source-verified | pass (honest) |
| Twelve-record cap | `RECORD_CAP_EXCEEDED`, no write | `wildlife.ts:801-803` | source-verified | pass |
| Four-control cap | `RECORD_CAP_EXCEEDED`, no ledger post | `wildlife.ts:689-691` | source-verified | pass |
| Insufficient cash (scout) | `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`, required and current cash | `registry/wildlife.ts:49-59` | source-verified | pass |
| Insufficient cash (install) | `INSUFFICIENT_FUNDS` with only `{fieldId, controlId}` | `wildlife.ts:696-698`; `registry/wildlife.ts:157` | source-verified | partial - no enabling tool or amount (WLD-goose-L5) |
| Habituation | efficacy decays to 0 at expiry; status shows remaining efficacy | `wildlife.ts:274-293`; `registry/wildlife.ts:233-260` | source-verified | pass (no proactive alert) |
| Duplicate control | `DUPLICATE_CONTROL`, no ledger post | `wildlife.ts:683-688` | source-verified | pass |
| Unknown field/product | `UNKNOWN_FIELD` / `UNKNOWN_PRODUCT` | `wildlife.ts:680-682`; `registry/wildlife.ts:41-43,132-134` | source-verified | pass |

## Trace

Every rejection path returns before any state mutation or ledger post except the out-of-season scout: `recordWildlifeObservation` deliberately treats an all-zero first sighting as a no-op (`:804-809`), but `scout_wildlife` does not inspect that outcome. It posts `crop_protection/cash` and reports `seamActive: true`/`damageModelActivated: !seamWasActive` even though the returned state has no `field.wildlife` seam. The next `get_wildlife_status` then reports `seamActive: false`, contradicting the scout result. Recovery is to scout a planted field in season, but the cash is not returned.

Habituation has no proactive alert when a control's efficacy is nearly gone; the agent must poll `get_wildlife_status`. That is friction, not a lost state.

## Verdict

Failure/recovery: **partially functional**. One High defect (charged no-op scout), one Low payload gap (install rejection detail).
