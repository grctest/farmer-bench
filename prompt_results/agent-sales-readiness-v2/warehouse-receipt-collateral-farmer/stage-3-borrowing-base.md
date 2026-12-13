# Stage 3 - Borrowing base

Question: does `collateralAdvanceCents` expand the available credit once per pledge, and
does a duplicated or stale pledge fail closed?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Advance rate | base | `COLLATERAL_ADVANCE_PCT = 60` | `src/farmbench/engine/credit.ts:832`; `src/farmbench/engine/lender.ts:334-336` | source-verified |
| Eligible sum | base | `eligibleCollateralCents` adds all five buckets | `src/farmbench/engine/lender.ts:314-327` | source-verified |
| Pledge value | funds key | `collateral_value:<id>` | `src/farmbench/engine/credit.ts:827-829` | source-verified |
| Pledged value | headroom | `pledgedCollateralValueCents` (released excluded) | `src/farmbench/engine/credit.ts:835-863` | source-verified |
| Pledge headroom | draw | `pledgedCollateralHeadroomCents` (60%) | `src/farmbench/engine/credit.ts:865-889` | source-verified |
| Draw ceiling | `borrow_operating_line` | `limitCents + collateralHeadroomCents` | `src/farmbench/tools/registry/finance.ts:379-391` | source-verified |
| Tier check | `borrow_operating_line` | `operatingLineCents + collateralHeadroomCents` | `src/farmbench/tools/registry/finance.ts:405-408` | source-verified |
| Persisted limit | lender review filing | `operatingLineLimit(tierCap, borrowingBaseFromState(state), ...)` | `src/farmbench/tools/registry/finance-credit.ts:692-696` | source-verified |
| Pledge idempotence | `pledge_collateral` | `recordCollateralPledge` returns the same list when pledged | `src/farmbench/engine/lender.ts:641-652` | source-verified |
| Stale marker | derivation | `deriveCollateralFunds` rebuilds from markers and drops unresolvable ids | `src/farmbench/engine/lender.ts:777-795` | source-verified |
| Release effect | derivation | released ids skipped | `src/farmbench/engine/lender.ts:786-793`; `credit.ts:841-846` | source-verified |

## What works

- A pledge is idempotent at the marker level, and headroom is recomputed from live markers, so pledging the same id twice does not double the *headroom* term.
- A stale or consumed lot resolves to null and drops out of `deriveCollateralFunds`, so a pledge on a sold lot contributes zero rather than its old value.
- Released pledges stop counting in both the headroom and the funds derivation.

## What is broken or missing

- **Pledged grain is counted twice at draw time.** `borrowingBaseFromState` already advances 60% on *every* receipted lot, pledged or not (`lender.ts:233-311`). `borrow_operating_line` then adds `pledgedCollateralHeadroomCents` - another 60% of the same pledged lot value (`finance.ts:379-391`). When a lender package is on file the persisted limit was sized from the base that already included the grain, so the same collateral backs 120% of its advance value.
- **The persisted limit is stale after release.** `lender_line_limit` is written only when a package is filed (`finance-credit.ts:704-707`). Releasing a lien or losing a lot lowers live headroom but leaves the persisted limit at its old value, so capacity does not fall back until the next filing.
- **A pledge is not bound to one asset id.** `resolveCollateralValueCents` matches a machine by `machineId` **or** `equipmentId` (`lender.ts:715-719`). A machine carries both, and an equipmentId can be shared by several machines. Pledging `machineId` and `equipmentId` records two markers and two funds keys for one asset (double headroom), while the machinery sale guard checks only `machineId` (`machinery.ts:1506-1510`).
- **No Night enforcement or margin call.** `LIEN_LOCK_MODE` is `memo_only` and `describeLienLock().enforced` is false (`transaction-friction.ts:376-392`); nothing reconciles pledge value against outstanding debt.

## Verdict for this stage

Partially functional: the 60% headroom is state-derived and idempotent per id, but the base double-counts pledged grain, the persisted limit is stale, and one asset can be pledged under two ids.

## Fixes

1. Exclude pledged (unreleased) lots from `eligibleCollateralFromState`, or stop adding `collateralHeadroomCents` to a persisted limit that was derived from the same base. One term for one asset.
2. Recompute or invalidate `lender_line_limit` on pledge/release/lot loss (or compute the draw ceiling live from `operatingLineLimit`).
3. Resolve collateral ids to one canonical asset key (e.g. `machine:<machineId>`, `lot:<lotId>`, `structure:<id>`) and reject aliases that resolve to an already-pledged asset. Make every sale guard use the same canonical key.

## Regression scenarios

- Positive: pledging one corn lot raises the draw ceiling by exactly 60% of its value, once.
- Negative: pledging the same lot twice, or the same machine by both ids, leaves the ceiling unchanged.
- Negative: after `release_lien`, the draw ceiling falls back immediately even without re-filing.
