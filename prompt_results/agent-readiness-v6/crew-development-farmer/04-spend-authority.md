# Stage 4 — Spend authority

**Stage verdict: Partially functional** — authority is checked at delegation and at scheduler activation in the correct units, but the over-limit guard's new rejection code is unregistered (harness fault), and the rejection carries no enabling-tool hint.

## Public surface and availability

| Tool / action | Registration | Phase / availability | Schema |
|---|---|---|---|
| `manage_workforce action=spend_limit` | `workforce.ts:201-212` | `M/A/E` | generated; `worker_id` mirrored to `workerId`; `limit_cents` mirrored to `limitCents` via `GENERATED_TOOL_ARG_ALIASES` (`registry-types.ts:251-262`) |
| `delegate_work_order` | `registry/delegation.ts:274-325` | `M/A/E`; `available = externalLaborAllowed(state) && employed worker exists` | generated; `work_order_id`, `worker_id`, `manager_id` admitted (`input-schema-fallbacks.json`) |

`MAX_SPEND_AUTHORITY_CENTS = 10_000_000` cents (`workforce.ts:68`). **source-verified**.

## Evidence matrix

| Gate | Verdict | Evidence (class) |
|---|---|---|
| Exposed | Pass — **except CD-01** | correct entries and aliases; `APPROVAL_REQUIRED` registered (`tool-codes.ts:414`); **`AUTHORITY_EXCEEDED` is not registered** and becomes `HARNESS_ERROR` in `dispatcher.ts:1575-1588` **source-verified** |
| Reachable | Pass | `setSpendLimit` requires an employed worker and finite non-negative cents; `delegate_work_order` requires an employed, rested, qualified hand and a queued/proposed order **source-verified** (`workforce.ts:886-893`, `delegation.ts:834-874`) |
| Executed | Pass | `withinSpendAuthority` is called in `delegateWorkOrder` (`delegation.ts:862-868`, once for manager, once for worker) and in `operatorQualifiedForOperation` at scheduler activation (`scheduler/index.ts:356-366`) **source-verified** |
| Effective | Pass | over-limit delegation returns `APPROVAL_REQUIRED` (`:864`); over-limit operator is refused at activation (`:365`). Units are cents on both sides: `delegatedJobCostCents(acres, estimatedCostCents)` returns `max(5000, acres*1800)` cents or an explicit bounded cents estimate (`workforce.ts:75-89`), compared directly against `spendLimitCents` (`:977-988`). No hours/acres-vs-cents confusion **source-verified** |
| Observable/recoverable | **Partial** | `APPROVAL_REQUIRED` carries no `enablingTool` hint in the tool data (`registry/delegation.ts:313-321`); the worker seam's `spendLimitCents` is published in `readiness` (`observe-views.ts:4702`). Recovery is to raise the limit with `manage_workforce action=spend_limit` (no separate approval tool exists) **source-verified** |
| Settled/durable | Pass | `setSpendLimit` writes only the worker seam, no cash movement; invariant requires `spendLimitCents >= 0` (`invariants-extra.ts:1796`) **source-verified** |
| Repeatable/economical | **Partial** | same call is idempotent on the seam; over-authority rejection returns `AUTHORITY_EXCEEDED` → `HARNESS_ERROR` with no state change but **counts as a harness error in attempt scoring** — see **CD-01** **source-verified** |

## Trace

- `setSpendLimit(state, workerId, limitCents)` → `UNKNOWN_WORKER`, `VALIDATION_ERROR` (non-finite/negative), `AUTHORITY_EXCEEDED` (> 10,000,000c), else `upsertWorkerSeam({spendLimitCents})` (`workforce.ts:881-903`). `manage_workforce` returns `result.code` verbatim (`:211`), so the unregistered code reaches the dispatcher.
- `withinSpendAuthority` returns `true` when no limit seam exists (owner or unset hand), else `delegatedJobCostCents(...) <= limit` (`workforce.ts:977-988`).
- `delegateWorkOrder` checks the manager first, then the worker, then qualification; the chosen hand is stamped on the queued order and survives dispatch (`delegation.ts:875-895`; `scheduler.md#Scheduling loop`).
- Scheduler activation re-checks authority using `delegatedJobCostCents(order.acres)` (`scheduler/index.ts:356-366`), so a limit lowered after delegation is enforced at activation too. **source-verified**.

## Notes / limitations

- No public `approve_work_order` tool exists; this matches the prompt's instruction not to invent one.
- No runtime probe of `APPROVAL_REQUIRED` or `AUTHORITY_EXCEEDED` was executed; the `HARNESS_ERROR` conclusion is derived from source control flow (`dispatcher.ts:1575-1588`) and is a source-verified impossibility of a clean rejection, not a probed result.
