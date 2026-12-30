# Stage 3 — Pledge

**Verdict: Partially functional** — a pledge records once under `COLLATERAL_PLEDGE_PREFIX` and does not double the borrowing base, but duplicate/stale lifecycle handling is incomplete and a second credit path bypasses the receipt gate.

Scenario: seed `warehouse-receipt-audit-1`, ruleset `standard`, opening `buildStartingState(catalog)`, horizon 365 days. No runtime probe; all rows `source-verified` unless noted.

## What must be true

A pledge is recorded once under `COLLATERAL_PLEDGE_PREFIX`; a duplicate or stale pledge fails closed without a second borrowing-base credit.

## End-to-end trace

| Trace element | Source reality | Evidence |
|---|---|---|
| Public tool / action | `pledge_collateral` (`finance`, `action: pledge`, phase `M/A/E`, order 21.8); aliases `record_collateral_pledge` and `record_lien_release` (stage 5). | `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` |
| Schema | Provider schema includes `collateral_id`/`collateral_value_cents` (accepts-and-ignores declared value), `lot_id`, `loan_id`, and other legacy keys; `additionalProperties: false`. | `source-verified` (read-only registry inspection) |
| Registration / availability | Registered once; provider-visible; available in M/A/E with no state predicate. | `source-verified` |
| Handler | `pledge_collateral`: requires `collateralId`; rejects an un-receipted stored lot with `INELIGIBLE_COLLATERAL` (`enablingTool: record_warehouse_receipt`); resolves value via `resolveCollateralValueCents`; unknown → `UNKNOWN_COLLATERAL`; records the pledge and writes `collateral_value:<id>` into `programsState.funds`. | `src/farmbench/tools/registry/finance-credit.ts#pledge_collateral` |
| Engine mutation | `recordCollateralPledge` appends `collateral_pledge:<id>` only when absent; optionally binds `collateral_secured:<id>:<loanId>` only when `loanId` is a real term loan. | `src/farmbench/engine/lender.ts#recordCollateralPledge`, `#isCollateralPledged`, `#COLLATERAL_PLEDGE_PREFIX` |
| Borrowing-base credit | `borrow_operating_line` / Night draws use `pledgedCollateralHeadroomCents(deriveCollateralFunds(state), applications)`; released ids are filtered by `pledgedCollateralValueCents`. | `src/farmbench/engine/credit.ts#pledgedCollateralHeadroomCents`, `#pledgedCollateralValueCents` |
| Scheduler / Night | `deriveCollateralFunds` is called on borrow and by `interestAccrualNight`; there is no scheduled pledge action. | `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` |
| Persisted state / invariants | `collateral_pledge:`, `collateral_secured:` and `lender_payoff:` markers live in `programsState.applications`; funds values are non-negative per `assertProgramsState`, which does not verify that each pledge id is a live lot. | `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` |
| Observation / alert | `buildObservation().lender.pledgedCollateralIds` is populated only when a pledge exists; `buildSalesObservationSlices` exposes per-lot `pledged` and `lienTool`; `get_lender_status` lists `pledgedCollateral` and `payoffReadyIds`. A `COLLATERAL_PLEDGED` notice is appended on each successful call. | `src/farmbench/engine/observe.ts#lenderObservation`, `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` |
| Ledger / NAV | No ledger posting and no NAV addition; pledge is a borrowing-base restriction only. | `source-verified` |

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Exposed | `pledge_collateral` and alias exported | Pass | `source-verified` |
| Reachable | Pledge a receipted lot | Pass (`OK`, notice written) | `source-verified`; committed test `tests/collateral-receipt.test.ts` |
| Executed | Un-receipted lot rejected with enabling tool | Pass (`INELIGIBLE_COLLATERAL`, `record_warehouse_receipt`) | `src/farmbench/tools/registry/finance-credit.ts#pledge_collateral` |
| Executed | Caller-declared `collateralValueCents` ignored and echoed | Pass | `source-verified` |
| Effective | Duplicate pledge cannot create a second headroom entry | Pass — `recordCollateralPledge` is idempotent and funds keyed by id; a duplicate returns `OK` with `alreadyPledged: true` rather than a refusal | `source-verified` |
| Effective | Unknown `loanId` does not bind | Pass — echoed in `ignoredArgs`; binding only to real term loans | `source-verified` |
| Effective | Stale/released pledge behaves correctly | **Fail (WR-08)** — after `release_lien`, the `collateral_pledge:` marker remains, so a second `pledge_collateral` returns `OK` but does not remove `lien_release:` and yields zero headroom; the lot stays sellable. | `src/farmbench/engine/lender.ts#recordCollateralPledge`, `#isCollateralPledged`, `#pledgedCollateralIds` |
| Effective | No collateral path bypasses the receipt gate | **Fail (WR-07)** — `request_credit` accepts a caller-supplied `collateralId` and records a pending pledge without validation; `settleDueCreditDisbursements` later converts it into a real `collateral_pledge:` marker even for an un-receipted or invented id. | `src/farmbench/tools/registry/finance-credit.ts#request_credit`, `src/farmbench/engine/finance.ts#settleDueCreditDisbursements` |
| Settled | Pledge survives tick/phase/year boundary | Pass (plain persisted markers) | `source-verified` |
| Repeatable | Pledge a second lot / second cycle | Works for a new lot; same-lot re-pledge is WR-08 | `source-verified` |

## Defects (open)

- **WR-07 (Medium):** `request_credit` collateral path does not validate the collateral id or require a warehouse receipt.
- **WR-08 (Medium):** a released lot cannot be re-pledged; the call silently produces no lien and no headroom.

See [findings-and-fixes.md](findings-and-fixes.md#wr-07) and [WR-08](findings-and-fixes.md#wr-08).
