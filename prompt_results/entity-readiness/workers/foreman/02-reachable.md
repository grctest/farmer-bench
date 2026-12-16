# Stage 2 - Reachable

**Gate:** availability, prerequisites, phase locks, capacity, cash and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Hire is reachable with cash | `hire_worker` charges the market ask; headcount bounded by `OWNER_SPAN_OF_CONTROL` with `HEADCOUNT_EXCEEDED` (`labor.ts:334-341`) | source-verified |
| Promotion needs an employed hand | `promote_worker` rejects unknown/unemployed/owner with `VALIDATION_ERROR` (`labor.ts:774-790`) | source-verified |
| Foreman is live capacity | `capacityResourcesForState` counts `1 + employed hands` (`src/farmbench/engine/scheduler/capacity.ts`) | source-verified |
| Delegation tools appear after first hire | documented in `lat.md/scheduler.md` "Supervisor hierarchy"; `promote_worker` description states the same | source-verified (documented) |
| Autonomy grant reachable | `set_autonomy_policy` → `setAutonomyPolicy`, which requires an employed foreman and `workerAvailable` (`src/farmbench/engine/worker-performance.ts:198-230`) | source-verified |

## Trace

- Public tool/action: `hire_worker`, `promote_worker`, `manage_workforce`, `set_autonomy_policy`.
- Registry entry: labor/performance entries.
- Schema: worker id and policy args.
- Availability predicate: employed-worker predicates.
- Handler: hire/promote/setAutonomyPolicy.
- Engine mutation: worker list, worker seam policy.
- Scheduler/Night caller: labour pass.
- Persisted state/invariants: `workerSeams[].reviewThreshold/autoVerify`.
- Observation/alert: `FOREMAN_NOT_AUTHORISED`, `MANAGER_EXHAUSTED`.
- Ledger/NAV settlement: hiring cost.
- Exact source symbols: `hireWorker`, `setAutonomyPolicy`.
- Evidence class: source-verified.

## Assessment

Pass. No caller-forged boolean can grant review authority; the policy is a persisted seam written only by the tool.
