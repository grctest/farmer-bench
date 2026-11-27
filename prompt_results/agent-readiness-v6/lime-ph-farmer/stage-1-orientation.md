# Stage 1: Orientation

## Verdict

**Partially functional.** Field, soil and nutrient reads expose pH, class, lime status and sufficiency from persisted state.

## Public surface and trace

- **Public tool / action:** get_field_status (*), get_soil_report/get_soil_status (*), get_nutrient_status (*)
- **Exact schema / aliases:** fieldId aliases; read-only.
- **Registration & availability predicate:** fieldWorkToolEntries, observabilityToolEntries, w3ReadToolEntries.
- **Handler:** observe.ts:1030 soilClassYieldMultiplier, :1051 limeStaleStatus.
- **Engine mutation:** None.
- **Scheduler / Night caller:** N/A.
- **Persisted state & invariants:** field.soil ph/lime history.
- **Observation / alert:** fieldDecisionProjection.
- **Ledger / NAV settlement:** No cash.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Multiple read tools (source-verified). |
| Reachable | Field state (source-verified). |
| Executed | Handlers live (source-verified). |
| Effective | Reads from persisted soil (source-verified). |
| Observable | Lime status named (source-verified). |
| Settled | Read-only (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| limeStaleStatus exposed in field reads | source-verified | tools/registry/observe.ts:1051; soil-grading.ts:347 |
| pH quality factor authority in soil.ts | source-verified | soil.ts:690 |
| Nutrient sufficiency authority in soil.ts | source-verified | soil.ts:751 |

## Notes

No additional stage-specific notes.
