# Stage 1 — Pledge authority

**Scope:** `pledgedCollateralValueCents` values only real pledged assets from
state, never a caller value.

**Outcome: fully functional (source-verified).**

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `pledge_collateral` (`finance-credit.ts:957`, order 21.8) and the alias `record_collateral_pledge` (`finance-credit.ts:1723`) are provider-visible via `financeCreditToolEntries` merged into `orderedTools`; both read `collateralId`/`collateral_id`. |
| Reachable | pass | A real asset resolves through `resolveCollateralValueCents` (`lender.ts:774`): machine/equipment `resaleValueCents`, structure `resaleValueCents`, or an inventory lot with a live warehouse receipt (`hasWarehouseReceipt`, `lender.ts:172`). `loanId` binds only to a `termLoans` id that exists. |
| Executed | pass | `pledge_collateral` derives value from state, persists `collateral_pledge:<id>` via `recordCollateralPledge` (`lender.ts:680`) and the derived `collateral_value:<id>` in `programsState.funds`; the alias forwards to the same handler (`creditAliasInvoke`, `finance-credit.ts:104`). Idempotent: an already-pledged id is not duplicated (`alreadyPledged`). |
| Effective | pass | `resolveCollateralValueCents` ignores any caller-supplied value (`collateralValueCents` / `collateral_value_cents` are echoed in `ignoredArgs`), rejects a lot without a warehouse receipt (`INELIGIBLE_COLLATERAL`), and returns `null` for an unknown id (`UNKNOWN_COLLATERAL`). `deriveCollateralFunds` (`lender.ts:841`) deletes every `collateral_value:` key and rebuilds from the live pledge markers, so a release or vanished asset cannot leave stale value behind. |
| Observable and recoverable | pass | The handler returns `collateralId`, `advancePct` (`COLLATERAL_ADVANCE_PCT = 60`), `collateralValueCents`, `collateralValueSource: 'asset'`, `borrowingHeadroomCents`, `ignoredArgs`, and the `COLLATERAL_PLEDGED` notice. `get_credit_status` / `get_lender_status` publish the borrowing base. |
| Settled and durable | pass | Pledge is a persisted marker + funds key (no ledger entry, no cash). It survives ticks and the crop-year boundary; `lender_line_limit` is year-keyed separately. |
| Repeatable and economical | pass | Re-pledging the same id is idempotent; the value is re-derived from current state, so it cannot compound. |

## Evidence matrix

| Element | Trace |
|---|---|
| Public tool | `pledge_collateral` (`finance-credit.ts:957`); alias `record_collateral_pledge` (`finance-credit.ts:1723`) |
| Handler | `finance-credit.ts:963` `invoke` |
| Mutation | `programsState.applications += collateral_pledge:<id>`; `programsState.funds[collateral_value:<id>] = state-derived cents` |
| Night caller | none — pledge is a tool-time state write |
| Observation | handler data block (`collateralValueSource: 'asset'`, `borrowingHeadroomCents`), `COLLATERAL_PLEDGED` notice; `get_lender_status` borrowing base |
| Ledger effect | none (no cash, no posting) |
| Exact symbols | `pledgedCollateralValueCents` (`credit.ts:979`), `pledgedCollateralHeadroomCents` (`credit.ts:1009`), `resolveCollateralValueCents` (`lender.ts:774`), `deriveCollateralFunds` (`lender.ts:841`), `hasWarehouseReceipt` (`lender.ts:172`) |
| Evidence class | `source-verified` |

## Notes

- `pledgedCollateralValueCents(funds, applications)` excludes any id with a
  recorded `lien_release:` marker and, when `applications` is supplied, any id
  without a `collateral_pledge:` marker. `borrow_operating_line` passes
  `applications` (`finance.ts:402`), so the ceiling is the approved-pledge set,
  not arbitrary funds keys.
- Stored-grain collateral cannot be tallied by a caller dictating a value; the
  warehouse receipt is required in the handler and again in
  `resolveCollateralValueCents`.
- No open finding for this stage.

