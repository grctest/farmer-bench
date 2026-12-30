# 04 — Spend authority

**Verdict: Partially functional (source-verified; runtime not re-probed).** The gate fires at both delegation and scheduler dispatch, and the cap is now bounded above (CW-01 resolved), but the amount it compares is a documented per-acre **proxy** (CW-05) and the recovery hint is wrong (CW-04).

## Public surface traced

| Item | Value | Symbol |
|---|---|---|
| Set limit | `manage_workforce action=spend_limit` (`M/A/E`), args `worker_id`, `limit_cents` | `workforceToolEntries` → `setSpendLimit` |
| Ceiling | `MAX_SPEND_AUTHORITY_CENTS` = 10,000,000c; above it returns `AUTHORITY_EXCEEDED` | `src/farmbench/engine/workforce.ts#setSpendLimit` |
| Cost basis | `delegatedJobCostCents(acres)` = `max(DELEGATED_JOB_BASE_COST_CENTS 5,000, acres × DELEGATED_SPEND_CENTS_PER_ACRE 1,800)` | `workforce.ts#delegatedJobCostCents` |
| Authority check | `withinSpendAuthority(state, workerId, acres, estimateCents)` — `limit === undefined ⇒ true`, else `cost ≤ limit` | `workforce.ts#withinSpendAuthority` |
| Delegation gate | `delegate_work_order` (`M/A/E`) → `delegateWorkOrder` checks **manager** then **worker** | `src/farmbench/engine/delegation.ts#delegateWorkOrder` (lines ≈891–895) |
| Dispatch gate | `operatorQualifiedForOperation` checks the bound worker when `order !== undefined` | `src/farmbench/engine/scheduler/index.ts` (≈line 358) |
| Rejection code | `APPROVAL_REQUIRED` (registered in `tools/tool-codes.ts`) | — |
| No public approval tool | none invented — authority is only `manage_workforce action=spend_limit` | — |

## Trace

- **Units.** Both sides are integer cents: `limitCents` (from the tool, integer) is compared to `delegatedJobCostCents`, which is `Math.round`ed. `withinSpendAuthority` passes `acres` plus a precomputed `estimatedCostCents`; `delegatedJobCostCents` returns the estimate unchanged when supplied, so delegation and dispatch compare the same proxy for the same order (`acres`).
- **Delegation (`delegateWorkOrder`).** `cashCostCents = delegatedJobCostCents(order.acres)`. Checks `withinSpendAuthority(state, managerId, order.acres, cashCostCents)` then `withinSpendAuthority(state, workerId, order.acres, cashCostCents)`. An owner-id manager (`W-owner`) has no seam and therefore no limit; only a foreman (or a worker with its own limit) can trigger the cap. The manager-id default is `ORG_OWNER_ID`, so an agent must pass `managerId` = an under-limit foreman (or set a limit on the assigned worker) to see `APPROVAL_REQUIRED`.
- **Dispatch (`operatorQualifiedForOperation`).** Called with the order from `runScheduler` and from `activateOperationWorkOrder`; refuses when the bound worker's own spend limit is below the order proxy. This is the "scheduler activation" half the prompt asks about — it exists and uses the same helper.
- **Owner path.** The owner early-returns before the spend check, which is consistent (the owner is the approver).
- **Order model.** `order.estimatedCostCents` does not exist on `WorkOrderState`; the only inputs are `order.acres`. There is no persisted real-cost estimate at order creation, so the proxy is the whole basis (CW-05).
- **Observability.** `observe-views.ts` publishes `spendLimitCents` per hand, and `get_delegation_status` / `delegationPolicyObservations` publish each foreman's `spendLimitCents`. The rejection carries `enablingTool` — but it is `'set_autonomy_policy'` (CW-04), which does not change spend authority.
- **Durability.** `spendLimitCents` persists on `state.workerSeams`; `assertStandingDutiesState` rejects a negative limit. No ledger movement (limit setting is free).
- **Repeatable.** Setting the limit again overwrites; `limitCents < 0` is `VALIDATION_ERROR`.

## Evidence matrix

| Gate | Result | Symbol | Evidence |
|---|---|---|---|
| Limit exposed + clamped at ceiling | ✅ (CW-01 fixed) | `setSpendLimit`, `MAX_SPEND_AUTHORITY_CENTS` | source-verified |
| `withinSpendAuthority` at delegation | ✅ | `delegateWorkOrder` | source-verified |
| `withinSpendAuthority` at dispatch/activation | ✅ | `operatorQualifiedForOperation` | source-verified |
| Units (cents vs cents, integer) | ✅ | `delegatedJobCostCents` / `limitCents` | source-verified |
| Amount compared is the real order cost | ❌ proxy (CW-05) | `delegatedJobCostCents` | source-verified |
| Recovery names the right tool | ❌ `set_autonomy_policy` (CW-04) | `tools/registry/delegation.ts` | source-verified |
| Idempotent re-delegation preserves authority | ❌ early return (CW-09) | `delegateWorkOrder` | source-verified |
| No invented approval tool | ✅ | registry | source-verified |

## Example arithmetic (source-derived, not a settlement claim)

- 40 ac direct-drilled order → proxy `max(5,000, 40 × 1,800) = 72,000c`. A foreman with `limit_cents = 50,000` is refused; 72,000 passes.
- A 1 ac spray order → `max(5,000, 1,800) = 5,000c`, so the published base cost means even a tiny job needs ≥ $50 authority.
- The true cash cost of a 40 ac harvest is not `72,000` — it includes fuel, machine wear and paid labour hours, so a 50,000c-capped foreman could still be allowed work that settles above the cap, and a cheap 5 ac harvest (fuel ~1–2k) can be refused by a 5,000c cap. This is the source-verified shape of CW-05.

## Findings

- **CW-04 (Medium)** — wrong `enablingTool` on `APPROVAL_REQUIRED`.
- **CW-05 (Medium)** — authority compares a provisional per-acre cost proxy, not the order's settlement cost.
- **CW-09 (Low)** — `if (order.operatorId === workerId) return { ok: true, state }` returns before the qualification/authority gates.
- **CW-10 (Low)** — `setSpendLimit` does not require a foreman/employed worker and offers no "clear limit" action other than the 10,000,000c ceiling.

See [findings-and-fixes.md](findings-and-fixes.md).

