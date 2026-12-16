# Path 3 - Spend authority on delegated work

Claim under test: `setSpendLimit` and `withinSpendAuthority` must block
over-limit orders with `APPROVAL_REQUIRED` (`lat.md/community-welfare.md#Owner
work capacity`, `lat.md/machinery-labor.md#Worker skill, authority, and standing
rosters`).

## What the docs promise

- `setSpendLimit` bounds delegated spend; an over-limit order is
  `APPROVAL_REQUIRED` (`lat.md/machinery-labor.md#Worker skill, authority, and
  standing rosters`).

## What the source does (source-verified)

- `MAX_SPEND_AUTHORITY_CENTS` = 10,000,000 ($100k)
  (`src/farmbench/engine/workforce.ts:68`). `setSpendLimit`
  (`workforce.ts:881`) rejects an unknown worker (`UNKNOWN_WORKER`), a
  non-finite/negative limit (`VALIDATION_ERROR`) and any limit above the cap
  (`AUTHORITY_EXCEEDED`). So "raise the limit to an enormous value" is refused,
  not clamped.
- `delegatedJobCostCents` (`workforce.ts:75`) = `max(5,000c,
  acres * 1,800c)` unless a finite non-negative estimate is passed; a
  non-finite estimate resolves to `Number.MAX_SAFE_INTEGER`, which can never fit
  a limit.
- `withinSpendAuthority` (`workforce.ts:977`) returns `true` when the worker has
  no `spendLimitCents` seam, otherwise compares the job cost to the limit.
- `delegateWorkOrder` (`src/farmbench/engine/delegation.ts:823`) checks the
  manager's authority (`:863`) and the worker's authority (`:866`), returning
  `{ ok: false, code: 'APPROVAL_REQUIRED' }` in both cases, before it writes the
  operator binding.
- The scheduler's `operatorQualifiedForOperation`
  (`src/farmbench/engine/scheduler/index.ts:358`) also refuses a bound operator
  whose authority does not cover the order, so a pre-set `operatorId` cannot
  skip the check at dispatch.

## Observed state changes

On success only `workOrders[i].operatorId` (and `status: proposed -> queued`),
one `WORK_ORDER_DELEGATED` notice and an operations-log row change. On refusal
the state is returned untouched.

## Rejection codes

`AUTHORITY_EXCEEDED` (limit above cap), `APPROVAL_REQUIRED` (delegation over
limit), `UNKNOWN_WORKER`, `VALIDATION_ERROR`, plus `MANAGER_NOT_FOREMAN`,
`WORK_ORDER_NOT_QUEUED`, `OPERATOR_EXHAUSTED`, `FOREMAN_NOT_AUTHORISED`,
`OPERATOR_NOT_QUALIFIED`.

## Score effect

None at the tool call; the order later consumes cash, crew and machine hours
through dispatch like any other work order.

## Verdict

PASS (source-verified), with a design note: an *unset* limit means unlimited
authority (`withinSpendAuthority` returns true), so the guard constrains only
foremen whose owner configured a limit. The cap prevents a caller from setting
an effectively infinite limit (finding F3 is advisory only).
