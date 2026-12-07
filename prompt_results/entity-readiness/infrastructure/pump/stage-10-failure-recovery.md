# Stage 10 — Failure modes and recovery

Each failure must have a specific, non-destructive rejection and an actionable recovery; a rejected repair must not mint condition or cash.

## Verdict

**Partially functional.** Rejections are specific and non-destructive, and repairs are idempotent, but several failure states are not surfaced consistently: condition-only failures (storm/flood) do not set `failed`, and repeated failure notices stack.

## Evidence matrix

| Failure | Behaviour | Location | Class |
|---|---|---|---|
| Overdue inspection | `INFRASTRUCTURE_INSPECTION_DUE` once/year, enabling `inspect_infrastructure_asset` | `infrastructure-assets.ts:3134-3146,3200-3207` | source-verified |
| Failed asset | `INFRASTRUCTURE_FAILED` + kind code each night, enabling `repair_infrastructure_asset` | `infrastructure-assets.ts:3197-3223` | source-verified |
| Blocked irrigation order | `IRRIGATION_ASSET_FAILED` with ids and repair tool | `field-work-irrigation-gates.ts:56-65` | source-verified |
| Blocked stock water | `waterSystemStatus.failed`/`supplyL=0` | `water-operations.ts:275-284` | source-verified |
| Blocked pasture | `PASTURE_ASSET_FAILED`, but `enablingTool: 'repair_infrastructure'` is unregistered | `housing.ts:517-521` | source-verified |
| Repair with no need | `PRECONDITION_FAILED` reason `NO_REPAIR_NEEDED`, no state change | `registry/infrastructure.ts:326-331` | source-verified |
| Repair without cash | `INSUFFICIENT_CASH`, no state change | `registry/infrastructure.ts:333-339` | source-verified |
| Construct with an unbound/incomplete order | `PRECONDITION_FAILED`, enabling `start_work_order` | `registry/infrastructure.ts:279-293` | source-verified |
| Construct with no remaining gain | `PRECONDITION_FAILED` reason `NO_CONSTRUCT_REMAINING` | `registry/infrastructure.ts:303-312` | source-verified |
| Storm/flood to condition 0 | No `failed` flag, no failure notice, but stock water drops to zero | `infrastructure-assets.ts:1321-1329,1777-1786` | source-verified |

## Trace

- **Public tool/action:** `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `irrigate_field`, livestock water.
- **Registration/availability predicate:** as in stages 1–6.
- **Handler:** repair, construct, gates.
- **Engine mutation:** guarded; rejected calls return the input state.
- **Scheduler/Night caller:** notice emission and order pause.
- **Persisted state/invariants:** failure dates validated.
- **Observation/alert:** codes above.
- **Ledger/NAV settlement:** cash only on successful repair.
- **Exact symbols:** as listed.
- **Evidence class:** source-verified.

## Notes

No rejected path mints condition or cash: the repair tool checks the need and cash before calling the engine, and the engine guard returns the same state. The main recovery gap is condition-only damage (P-10).
