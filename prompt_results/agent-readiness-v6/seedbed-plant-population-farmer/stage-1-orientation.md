# Stage 1: Orientation

## Verdict

**Partially functional.** Field, soil and replant advice reads are live; blocked fields name the enabling operation through projection helpers.

## Public surface and trace

- **Public tool / action:** get_field_status (*), get_soil_status/get_soil_report (*), get_replant_advice (*)
- **Exact schema / aliases:** fieldId aliases; read-only phase *, no mutation.
- **Registration & availability predicate:** fieldWorkToolEntries, schedulerToolEntries, observabilityToolEntries, w3ReadToolEntries.
- **Handler:** Observability field view (observability.ts:564 trafficabilityReason); replant advice (:2454-2456).
- **Engine mutation:** None.
- **Scheduler / Night caller:** N/A.
- **Persisted state & invariants:** field soil state, prior stand.
- **Observation / alert:** fieldDecisionProjection; replant advice uses crustingEmergenceLossFraction/replantTriggered.
- **Ledger / NAV settlement:** No cash.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Multiple read entries (source-verified). |
| Reachable | Field state (source-verified). |
| Executed | Handlers live (source-verified). |
| Effective | Advice read-only (source-verified). |
| Observable | Next enabling operation disclosed (source-verified). |
| Settled | Read-only (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Trafficability reason exposed in field view | source-verified | tools/registry/observability.ts:564 |
| Replant advice uses live timing-curve helpers | source-verified | observability.ts:2454-2456 |
| isTrafficable authority in soil.ts | source-verified | soil.ts:630-631 |

## Notes

No additional stage-specific notes.
