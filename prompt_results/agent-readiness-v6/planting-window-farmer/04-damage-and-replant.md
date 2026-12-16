# Stage 4 - Damage and replant

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_replant_advice`, `plant_field` (replant path), zone terminate/replant |
| Reachable | Pass |
| Executed | Pass (source) |
| Effective | **Partial** - the trigger table may be read under a caller-supplied crop (`F28-A`) |
| Observable/recoverable | Pass - failed replant leaves state intact |
| Settled/durable | Pass (source) |
| Repeatable/economical | Not established |

## Evidence Matrix

| Claim | Source symbol | Class |
|---|---|---|
| Persisted planting day and 48 h rain are used | `src/farmbench/tools/registry/observability.ts` (`get_replant_advice`), `stand.plantingDay`, `stand.crustRain48hMm` | SV |
| Caller planting day / rain are echoed as ignored | `ignoredCallerFields` in the same handler | SV |
| Caller `crop` overrides the stand crop for the trigger table | same handler: `const cropArg = stringArgAny(input,'crop','cropId','crop_id') || stand?.cropId` | SV |
| Crusting loss comes from stand rain and soil texture | `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction` | SV |
| Replant trigger needs a positive population target | `#replantTriggered` | SV |
| Season feasibility is checked | `replantFeasibleForDay` in the same handler | SV |

## Trace

- Tool: `get_replant_advice` (read-only).
- Availability: real field id.
- Handler mutation: none.
- Scheduler/Night: agronomy persists crusting/population and kill causes.
- Persisted state: stand population, death cause, hail damage.
- Observation: trigger, crust loss, feasibility, hail recommendation.
- Ledger/NAV: none.
- Rejection/recovery: unknown field rejected.

## Notes

`F28-A` is Low: the override changes only which trigger row is consulted; it cannot write state or award cash. Fix by preferring `stand.cropId` and echoing caller `crop` as ignored.
