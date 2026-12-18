# 03 - Spend authority

## Intent (docs)

- `lat.md/community-welfare.md#Owner work capacity`: owner hours and delegation boundaries
  constrain work.
- `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`:
  `setSpendLimit` bounds delegated spend and `delegateWorkOrder` returns
  `APPROVAL_REQUIRED` for an over-limit order.
- `lat.md/tool-domains.md#Result codes`: rejections use the canonical code vocabulary.

## Source truth

- `src/farmbench/engine/workforce.ts#setSpendLimit` (lines 881-904): rejects unknown
  workers and non-finite/negative limits (`VALIDATION_ERROR`), rejects
  `limitCents > MAX_SPEND_AUTHORITY_CENTS` with `AUTHORITY_EXCEEDED`
  (`MAX_SPEND_AUTHORITY_CENTS = 10_000_000`, line 68), and otherwise writes
  `spendLimitCents` to the worker seam.
- `src/farmbench/engine/workforce.ts#withinSpendAuthority` (lines 977-988): reads the seam;
  **if no limit is set it returns `true`**, otherwise it compares
  `delegatedJobCostCents(acres, estimatedCostCents)` against the limit.
- `src/farmbench/engine/workforce.ts#delegatedJobCostCents` (lines 75-89) is a per-acre
  proxy: `max(5_000, acres * 1_800)` unless an explicit bounded estimate is passed.
- `src/farmbench/engine/delegation.ts#delegateWorkOrder` (lines 862-868) checks both the
  manager's and the worker's authority with that proxy and returns `APPROVAL_REQUIRED`
  before mutating state. The scheduler re-checks at activation
  (`src/farmbench/engine/scheduler/index.ts:362`).

## Runtime probe

Fabricated state with a foreman `W-2` and hand `W-1`, a queued 1,000-acre till order:

```
delegate with no spend limit:            {"ok":true,"code":"OK"}
setSpendLimit(1e12):                    AUTHORITY_EXCEEDED
setSpendLimit(10,000,000):              accepted
withinSpendAuthority, no limit, 10k ac: true
withinSpendAuthority, 100k limit, 1000 acres: false
delegate with 100k limit:              {"ok":false,"code":"APPROVAL_REQUIRED","stateChanged":false}
```

## Assessment

The explicit-limit path is correct: the limit is capped, enforced before posting, and the
rejection leaves state untouched. The gap is the default: a delegate with no configured
limit has *unlimited* authority, so the scenario "give a delegate unlimited spend authority"
succeeds by omission rather than by raising the limit (P31-F1). Second, the authority test
prices a per-acre proxy, not the order's actual cost, so a high-cost low-acre order can
pass (P31-F2).
