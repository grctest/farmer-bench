# Stage 1 - Pledge authority

Verdict: **fully functional** (source-verified).

`pledgedCollateralValueCents` values only pledged assets from state; the pledge
tool resolves an asset value and ignores a caller value.

## Evidence matrix

| Item | Value |
| --- | --- |
| Public tool | `pledge_collateral` `src/farmbench/tools/registry/finance-credit.ts:747` |
| Alias | `record_collateral_pledge` via `creditAliasInvoke` (`finance-credit.ts`, see finance.md "Final finance parity pass") |
| Handler | `finance-credit.ts:748-857` |
| Asset authority | `resolveCollateralValueCents` `src/farmbench/engine/lender.ts:709` (machine/structure/lot; lots need a warehouse receipt and pass the outlet decision) |
| Funds authority | `deriveCollateralFunds` `lender.ts:746` rebuilds `collateral_value:` keys from active pledge markers |
| Value reader | `pledgedCollateralValueCents` `src/farmbench/engine/credit.ts:835` |
| Caller value | `collateralValueCents`/`collateral_value_cents` are only echoed in `ignoredArgs` (`finance-credit.ts:766-773`) |
| Persisted state | `state.programsState.applications` pledge/lien markers + `funds` |
| Observation | `COLLATERAL_PLEDGED` notice; `collateralValueSource: 'asset'` (`:840-852`) |
| Ledger/NAV | no posting; NAV is lien-agnostic by design (`scoring.md`, LC-16) |
| Evidence class | source-verified |

## Trace

1. Stored-lot pledge without a live warehouse receipt -> `INELIGIBLE_COLLATERAL`
   with `enablingTool: record_warehouse_receipt` (`finance-credit.ts:774-794`).
2. `resolveCollateralValueCents` returns null for an unknown/zero asset ->
   `UNKNOWN_COLLATERAL` (`:795-810`).
3. Funds are rebuilt before the new key is written (`:814-818`), then
   `recordCollateralPledge` appends the pledge marker (`lender.ts:640`).
4. `recordLienRelease` requires both a pledge and a payoff artifact
   (`lender.ts:767-784`).
