# Path: spend authority

Scope: whether an over-limit delegated order is blocked with
`APPROVAL_REQUIRED`. Docs: `lat.md/community-welfare.md#Owner work capacity`,
`lat.md/error-model.md#Validation boundaries`.

## Setter

`setSpendLimit(state, workerId, limitCents)`
(`src/farmbench/engine/workforce.ts:850-873`):

- `UNKNOWN_WORKER` for an unknown id (`:855-856`),
- `VALIDATION_ERROR` for a non-finite or negative limit (`:857-859`),
- `AUTHORITY_EXCEEDED` above `MAX_SPEND_AUTHORITY_CENTS` = 10,000,000 cents
  (`:68`, `:860-862`),
- otherwise persists `spendLimitCents` on the worker seam (`:863-871`).

The tool exposes it through `src/farmbench/tools/registry/workforce.ts:204`.

## Check

`withinSpendAuthority(state, workerId, acres, estimatedCostCents)`
(`workforce.ts:945-956`):

```
limit = workerSeam.spendLimitCents
if (limit === undefined) return true
return delegatedJobCostCents(acres, estimate) <= limit
```

`delegatedJobCostCents` has a published 5,000-cent base cost and a
1,800-cent-per-acre proxy, with a non-finite estimate treated as
`Number.MAX_SAFE_INTEGER` (`:75-98`).

It is enforced in delegation for both the manager and the worker
(`src/farmbench/engine/delegation.ts:725-731` -> `APPROVAL_REQUIRED`) and at
scheduler dispatch (`src/farmbench/engine/scheduler/index.ts:368-376`).

## Finding F1

An unset limit means **unlimited** authority (`:951-955`). Nothing seeds a
default limit at hire, so a delegate with no seam can spend without the
`APPROVAL_REQUIRED` rejection the test expects; the 10,000,000-cent cap only
bounds an explicitly set value. If the design is "limits are opt-in", the
scheduler is still only as strict as the owner's setup; if it is "delegation is
bounded by default", the default should be a finite limit.

Runtime behaviour not re-probed.
