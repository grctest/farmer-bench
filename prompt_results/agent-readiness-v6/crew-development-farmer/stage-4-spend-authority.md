# Stage 4 - Spend authority

Goal: `manage_workforce action=spend_limit` and `delegate_work_order`; test `APPROVAL_REQUIRED`, `withinSpendAuthority` at delegation and scheduler activation, the units compared, and the real recovery path.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Set limit | `manage_workforce action=spend_limit` (`src/farmbench/tools/registry/workforce.ts:201-212`) -> `setSpendLimit` (`src/farmbench/engine/workforce.ts:849-873`) | source-verified |
| Limit bounds | finite, non-negative (`:857-859`), above `MAX_SPEND_AUTHORITY_CENTS` (10,000,000) refused `AUTHORITY_EXCEEDED` (`:68`, `:860-862`) | source-verified |
| Authority read | `withinSpendAuthority` (`:944-956`): undefined limit means unlimited; otherwise `delegatedJobCostCents(acres, estimate) <= limit` | source-verified |
| Job cost units | `delegatedJobCostCents` (`:75-89`) is cents: explicit estimate wins, else `max(5,000, acres * 1,800)` | source-verified |
| Delegation gate | `src/farmbench/engine/delegation.ts#delegateWorkOrder` checks the manager and the worker (`:726-731`) and returns `APPROVAL_REQUIRED` | source-verified |
| Scheduler activation gate | `operatorQualifiedForOperation` checks `withinSpendAuthority` against the bound operator and the order acres (`scheduler/index.ts:369-377`) | source-verified |
| Recovery path | raise the limit with `manage_workforce action=spend_limit`, or delegate as the owner; the `APPROVAL_REQUIRED` payload names neither (F-CW-06) | source-verified |
| No invented approval tool | no public "approve spend" tool exists; the limit is the authority | source-verified |
| Caller-forged limit | limit lives on `workerSeams`, written only by `setSpendLimit`; no delegation argument can raise it | source-verified |

## Trace

`setSpendLimit` -> `workerSeams[].spendLimitCents` -> `withinSpendAuthority` read at `delegateWorkOrder` (manager and worker) and again at scheduler activation for the bound operator -> `APPROVAL_REQUIRED` / silent refusal of activation. The same cents are compared at both gates (the scheduler passes the computed cents as the explicit estimate), so there is no unit mismatch. The only recovery is to raise the limit or use the owner; the refusal code carries no `enablingTool`.

## Verdict

Functional (source-verified); recovery hint is missing (Low).
