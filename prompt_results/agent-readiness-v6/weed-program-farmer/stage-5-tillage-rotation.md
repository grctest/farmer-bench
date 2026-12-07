# Stage 5 - Tillage and rotation

`set_tillage_system`, `start_work_order operation=till`, and `plant_field`,
including policy conflicts, residue/erosion/compaction, rotation history and
weed-pressure feedback.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | Tillage and planting tools are registered. |
| Reachable | pass | Standard operations. |
| Executed | pass | Policy is enforced at booking, not just advised. |
| Effective | pass | Residue, compaction, erosion multiplier, rotation quality and weed pressure are consumed. |
| Observable/recoverable | pass | Conflict returns a coded refusal with the reason (`registry-work-orders.ts:531-540`). |
| Settled/durable | pass | History records persist; policy settlement runs each tick. |
| Repeatable/economical | pass | Deterministic and repeatable. |

## Trace

- Public tool/action and schema: `set_tillage_system`, `start_work_order operation=till`, `plant_field`.
- Registration/availability: provider-visible.
- Handler: till booking `src/farmbench/tools/registry-work-orders.ts:531`; contractor `src/farmbench/tools/registry/machinery/hire-contractor.ts:298`.
- Engine mutation: `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement` (`:144`).
- Scheduler/Night caller: agronomy Night (`src/farmbench/engine/agronomy.ts:1442-1458`).
- Persisted state/invariants: `field.tillageSystem`, history entries.
- Observation/alert: conflict reason `NO_TILL_FORBIDS_TILL` style (`tillage-policy.ts:94`).
- Ledger/NAV: fuel multiplier and contractor charges.
- Source symbol: `src/farmbench/engine/tillage-policy.ts#tillageSystemForbids` (`:98`), `src/farmbench/engine/field-history.ts#rotationAcceptance` (`:138`), `#plantingRotationQuality` (`:644`), `src/farmbench/engine/crop-quality.ts#rotationWeedPressure` (`:1715`).
- Evidence class: source-verified.

## Notes

Booking returns a coded envelope (`registry-work-orders.ts:531-540`) rather
than throwing, so a policy conflict is a recoverable rejection. Rotation
quality reads history in stored order; see F-41-3 for the ordering assumption.
