# Stage 10 — Failure modes and recovery

Each generator failure must have a specific non-destructive rejection and an actionable recovery; rejected repairs must not mint condition or cash.

## Verdict

**Partially functional.** Rejections and recovery are specific and safe, but the `failed` flag is inconsistent between weather and Night/inspection paths, and multi-generator capacity collapses on one failure.

## Evidence matrix

| Failure | Behaviour | Location | Class |
|---|---|---|---|
| Overdue inspection | due notice (once/year) with `inspect_infrastructure_asset` | `infrastructure-assets.ts:3134-3146,3200-3207` | source-verified |
| Failed generator | failure notices with `repair_infrastructure_asset`; power stops | `infrastructure-assets.ts:3197-3223`; `power-system.ts:120-152` | source-verified |
| Fuel exhausted during outage | `OUTAGE_FUEL_EXHAUSTED` with `refuel_generator` | `power-system.ts:382-404` | source-verified |
| Low reserve | `GENERATOR_LOW_RESERVE` alert | `power-system.ts:776-799` | source-verified |
| Repair with no need | `PRECONDITION_FAILED` `NO_REPAIR_NEEDED` | `registry/infrastructure.ts:326-331` | source-verified |
| Repair without cash | `INSUFFICIENT_CASH` | `registry/infrastructure.ts:333-339` | source-verified |
| Unbound construct order | `PRECONDITION_FAILED`, `start_work_order` | `registry/infrastructure.ts:279-293` | source-verified |
| One of several generators fails | all backup capacity disabled | `power-system.ts:125-130` | source-verified |
| Weather damage to ≤20 condition | power disabled via condition, but `failed` unset | `power-system.ts:125-130`; `infrastructure-assets.ts:1321-1329` | source-verified |

## Trace

- **Public tool/action:** inspect, repair, refuel, construct, power status.
- **Registration/availability predicate:** as stages 1–5.
- **Handler:** repair/construct/refuel/gates.
- **Engine mutation:** guarded; rejected calls return the input state.
- **Scheduler/Night caller:** `advanceInfrastructureNight`, `advancePowerNight`.
- **Persisted state/invariants:** failure dates; power state.
- **Observation/alert:** codes above.
- **Ledger/NAV settlement:** repair/refuel post only on success.
- **Exact symbols:** as listed.
- **Evidence class:** source-verified.

## Notes

No rejected repair mints condition or cash. The lien-blocked sale failure mode from the prompt belongs to the sale side, not the generator; it is out of this entity's scope and was not audited here.
