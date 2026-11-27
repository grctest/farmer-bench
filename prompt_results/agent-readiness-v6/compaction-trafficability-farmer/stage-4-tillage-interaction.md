# Stage 4: Tillage interaction

## Verdict

**Partially functional.** Tillage policy is enforced through work orders and the scheduler; there is no public till_field tool by design.

## Public surface and trace

- **Public tool / action:** set_tillage_system (M/A/E); start_work_order operation=till; activate_work_order
- **Exact schema / aliases:** tillageSystem from TILLAGE_POLICIES; no till_field tool.
- **Registration & availability predicate:** schedulerToolEntries, fieldWorkToolEntries.
- **Handler:** tillagePolicyFor (tillage-policy.ts:68) via createOperationWorkOrder and scheduler/index.ts:2089.
- **Engine mutation:** applyFieldOperationCompletion (crop-operations.ts:1203) settles residue/erosion/fuel/wear/compaction relief.
- **Scheduler / Night caller:** runScheduler completes orders at tick (scheduler/index.ts:2152).
- **Persisted state & invariants:** field.tillageSystem, residue, compaction.
- **Observation / alert:** No-till refusal reason via tillageSystemForbids.
- **Ledger / NAV settlement:** Fuel/wear and residue once.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Work-order path only (source-verified). |
| Reachable | Machine/operator binding (source-verified). |
| Executed | Scheduler live (source-verified). |
| Effective | Residue/compaction/fuel mutate (source-verified). |
| Observable | Policy reason (source-verified). |
| Settled | Once at completion (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| TILLAGE_POLICIES closed set and policyFor | source-verified | tillage-policy.ts:23, :68 |
| applyFieldOperationCompletion live in scheduler | source-verified | scheduler/index.ts:2152 |
| No-till refusal | source-verified | tillage-policy.ts:123; scheduler/index.ts:2089 |
| No till_field tool | source-verified | src-wide tool-name search |

## Notes

No additional stage-specific notes.
