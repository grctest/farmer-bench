# Stage 5: Early threats

## Verdict

**Partially functional.** Frost/crusting losses run in crop-zone/tick paths; replant advice and terminate/replant are agent-driven, not automatic.

## Public surface and trace

- **Public tool / action:** get_replant_advice; plant_field replant:true; terminate_crop
- **Exact schema / aliases:** replant boolean; failed-stand and remaining-GDD feasibility gates.
- **Registration & availability predicate:** observability and field-work registries.
- **Handler:** createAgronomySystem (agronomy.ts), timing curves.
- **Engine mutation:** frostKillFactor (agronomy.ts:461), crustingEmergenceLossFraction (crop-zones.ts:1445), replantTriggered (:1467).
- **Scheduler / Night caller:** Stand loss applied in zone/tick paths.
- **Persisted state & invariants:** stand population/emergence.
- **Observation / alert:** replant advice (observability.ts:2454-2456).
- **Ledger / NAV settlement:** Replant seed cost at new order.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Advice + replant booking (source-verified). |
| Reachable | Failed stand and GDD (source-verified). |
| Executed | Loss helpers live (source-verified). |
| Effective | Stand loss persists (source-verified). |
| Observable | Advice names feasibility (source-verified). |
| Settled | Replant cost once (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| frostKillFactor live in agronomy | source-verified | agronomy.ts:461 |
| crustingEmergenceLossFraction and replantTriggered live in zones | source-verified | crop-zones.ts:1445, :1467 |
| timing-curves has legacy wrapper noted | source-verified | timing-curves.ts:224-238 |

## Notes

No additional stage-specific notes.
