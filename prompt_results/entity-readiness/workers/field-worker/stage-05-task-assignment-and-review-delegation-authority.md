# Stage 5 — Task assignment and review/delegation authority

**Stage verdict: Partially functional.** Field work orders bind through `TASK_KIND_SPECS` and `delegateWorkOrder`; `verifyTask` allows owner or foreman review with autonomy policy, and foreman allowlist covers fence/ditch but not scouting.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `delegate_work_order` and `verify_task` registered once (source-verified) |
| Reachable | PASS | Owner or configured foreman; queued/proposed orders only (source-verified) |
| Executed | PASS | `delegateWorkOrder` binds `operatorId` (source-verified) |
| Effective | PASS | Qualification callback rechecks operator (source-verified) |
| Observable | PASS | `WORK_ORDER_DELEGATED` notice and status tool (source-verified) |
| Settled | PASS | Rejected binding returns unchanged state (source-verified) |
| Repeatable | PASS | Review reopen path exists (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `delegateWorkOrder` checks fatigue/injury/spend/qualification | `src/farmbench/engine/delegation.ts:590-650` | source-verified |
| `verifyTask` owner-or-foreman with autonomy | `src/farmbench/engine/delegation.ts:221-320` | source-verified |
| `FOREMAN_TASK_ALLOWLIST` excludes `scouting_transect` | `src/farmbench/engine/delegation.ts:428-440` | source-verified |
| `FOREMAN_BLOCKED_OPERATIONS` = spray/harvest | `src/farmbench/engine/delegation.ts:441-454` | source-verified |
| `ORG_OWNER_ID = 'W-owner'` | `src/farmbench/engine/delegation.ts:30` | source-verified |

## Full trace

- **Public tool + schema.** `delegate_work_order` (`delegation` registry), `verify_task`. _[source-verified]_
- **Handler.** `delegateWorkOrder` requires `queued`/`proposed`, employed, fatigue<90, no injury, spend authority, and optional `isQualified`. _[source-verified]_
- **Engine mutation.** Sets `workOrders[i].operatorId`; emits notice. Failure returns original state — no phantom completion. _[source-verified]_
- **Scheduler / Night.** `operatorQualifiedForOperation` is passed as `isQualified` by callers; re-checked at activation. _[source-verified]_
- **Observation.** `get_delegation_status` and `get_task_queue` expose blockers. _[source-verified]_
- **Ledger / NAV.** No money moves at binding; failed critical pay withheld at Night via `settleWorkerPay`. _[source-verified]_
- **Exact symbols.** `delegateWorkOrder`, `verifyTask`, `FOREMAN_TASK_ALLOWLIST`, `FOREMAN_BLOCKED_OPERATIONS`, `setAutonomyPolicy`. _[source-verified]_
- **Evidence class.** Source-verified; No runtime probe was performed (no operator authorization); dispatcher success is **not runtime-probed**. _[source-verified]_

## Consequence

Delegation and review are wired with specific rejection codes and safe rollback; crop scouting is not foreman-delegable, matching the prompt's expectation. No stage-specific defect beyond the shared ramp/recovery caveats.
