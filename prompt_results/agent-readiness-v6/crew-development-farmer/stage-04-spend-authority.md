# Stage 4: Spend authority

Whether a per-worker spend limit is bounded, checked at delegation and at scheduler activation, and whether `APPROVAL_REQUIRED` has a real recovery path.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `manage_workforce action=spend_limit` (`tools/registry/workforce.ts:201-212`), `delegate_work_order` (`tools/registry/delegation.ts:276-325`). |
| Reachable | Verified | Worker must exist; limit 0..`MAX_SPEND_AUTHORITY_CENTS` (`engine/workforce.ts:835-847`). |
| Executed | Verified (symbol) | `setSpendLimit` (`:835-858`), `withinSpendAuthority` (`:930-941`), `delegateWorkOrder` (`engine/delegation.ts:668-758`). |
| Effective | Partial | Delegation checks the *manager's* limit (`delegation.ts:707-710`) while the scheduler and `isQualified` check the *operator's* (`scheduler/index.ts:359-369`). The two authorities can disagree, and an operator over-limit surfaces `OPERATOR_NOT_QUALIFIED` rather than the documented `APPROVAL_REQUIRED` (CW-06). |
| Observable | Verified | `APPROVAL_REQUIRED` on manager over-limit; no approval tool is invented. |
| Settled | Verified | Limit persisted on the seam; no cash moves at limit-setting. |
| Repeatable | Verified | Limit can be raised or lowered by the owner. |

## Trace

- Public tool/action: `manage_workforce action=spend_limit`, `delegate_work_order`.
- Registration/availability: labor domain, `M/A/E`; delegation requires external labor allowed and an employed worker (`tools/registry/delegation.ts:280-282`).
- Handler: workforce spend_limit branch; delegation handler with `operatorQualifiedForOperation`.
- Engine mutation: `workerSeams.spendLimitCents`; work-order `operatorId`.
- Scheduler/Night caller: `operatorQualifiedForOperation` at activation.
- Persisted state/invariants: `WorkerSeamState`, `WorkOrderState`.
- Observation/alert: delegation notice and org/task views.
- Ledger/NAV: delegated job cost is a later scheduler cost, not posted at delegation.
- Source symbol: `src/farmbench/engine/workforce.ts#withinSpendAuthority`.
- Evidence class: source-verified.

## Verdict

Partially functional. The published `MAX_SPEND_AUTHORITY_CENTS` ceiling is now enforced (CW-01 resolved), but the delegation and activation checks use different subjects and the refusal code is inconsistent.
