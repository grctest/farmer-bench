# Stage 3 - Collateral

`pledge_collateral`, `release_lien`, `request_credit collateralId=...`,
`borrow_operating_line`, asset-derived value, headroom, duplicates and
lien-sale guards.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `pledge_collateral` (`src/farmbench/tools/registry/finance-credit.ts:747`), `release_lien` (`:863`), `borrow_operating_line` (`src/farmbench/tools/registry/finance.ts:329`). |
| Reachable | pass | Needs a real machine/structure/receipted lot. |
| Executed | pass | Pledge/release write application markers; value resolves from assets. |
| Effective | partial | Value is asset-derived, but a released pledge cannot be re-established (F-43-1). |
| Observable/recoverable | partial | Release requires payoff; re-pledge silently no-ops while reporting OK. |
| Settled/durable | pass | Markers persist; funds rebuilt from active pledges (`lender.ts:746-764`). |
| Repeatable/economical | partial | Duplicate pledge is idempotent, but the released state is sticky. |

## Trace

- Public tool/action and schema: `pledge_collateral {collateralId, loanId?}`; `release_lien {collateralId}`; `request_credit {product, amountCents, collateralId?}`; `borrow_operating_line`.
- Registration/availability: provider-visible; phase M/A/E.
- Handler: finance-credit and finance registries.
- Engine mutation: `programsState.applications` and `funds`.
- Scheduler/Night caller: pending-pledge settlement and borrowing-base reads.
- Persisted state/invariants: `collateral_pledge:`, `collateral_pledge_pending:`, `lien_release:`, `lender_payoff:`.
- Observation/alert: `UNKNOWN_COLLATERAL`, `INELIGIBLE_COLLATERAL` with `enablingTool` (`finance-credit.ts:784-809`).
- Ledger/NAV: pledge itself posts nothing; borrowing base raises the line.
- Source symbol: `src/farmbench/engine/lender.ts#eligibleCollateralFromState` (`:233`), `#borrowingBaseFromState` (`:308`), `#recordCollateralPledge` (`:640`), `#recordLienRelease` (`:767`), `#lienSaleGuard` (`:815`).
- Evidence class: source-verified.

## Notes

Values are asset-derived: `resolveCollateralValueCents` looks up the machine,
structure or receipted lot and applies the shared outlet decision
(`lender.ts:708-743`); caller `collateralValueCents` is echoed as ignored
(`finance-credit.ts:766-773`). Lien guards exist on markets, machinery,
logistics, market-channels and structures outlets (grep of `enablingTool:
'release_lien'`). The defect is recovery, not valuation (F-43-1).
