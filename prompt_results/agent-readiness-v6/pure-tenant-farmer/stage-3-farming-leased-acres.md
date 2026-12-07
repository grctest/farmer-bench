# Stage 3: Farming leased acres

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: new leased fields enter the normal agronomy/scheduler path; water and work orders are not blocked by an owned-land assumption.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Reachable | irrigation feasibility | `checkIrrigationFeasibility` (`water-rights.ts:640`) called at `field-work-irrigation-gates.ts:70` | source-verified | pass |
| Effective | field-local agronomy | `createAgronomySystem` (`agronomy.ts:1209`); per-field uptake `agronomy.ts:1762-1764` | source-verified | pass |
| Executed | scheduler completion | `runScheduler` (`scheduler/index.ts:663`); `applyFieldOperationCompletion` (`crop-operations.ts:1533`) | source-verified | pass |
| Effective | tillage policy respected | `tillageConflictReason` (`tillage-policy.ts:86`) enforced at `registry-work-orders.ts:531` | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `order_input`, `plant_field`, `irrigate_field`, `harvest_field`, `activate_work_order` are registered in their respective domains; arguments resolve through `TOOL_ARG_KEYS_BY_NAME` (`input-schema-fallbacks.ts:287`).
- **Registration/availability:** work-order creation and activation are gated by the scheduler tool domain and phase (`registry-work-orders.ts`).
- **Handler:** `create_lease`/auction append a real field with unique id and soil, so planting/irrigation handlers operate on a normal field (`leases.ts:468-481`).
- **Engine mutation:** field operation completion mutates the field's stand, soil and residue through `applyFieldOperationCompletion` (`crop-operations.ts:1533`).
- **Scheduler/Night caller:** `runScheduler` (`scheduler/index.ts:663`) completes bound work orders.
- **Persisted state/invariants:** fields are keyed by unique monotonic `F-###` ids (`leases.ts:224-233`).
- **Observation/alert:** irrigation gates return feasibility data rather than silently failing (`field-work-irrigation-gates.ts:70`).
- **Ledger/NAV:** input purchases and harvest receipts post through the standard ledger.
- **Source symbol:** `checkIrrigationFeasibility` (`water-rights.ts:640`).
- **Evidence class:** source-verified.

## Result

No owned-land dependency was found in the production path for leased fields. No defect in the traced scope. Not re-probed at runtime.
