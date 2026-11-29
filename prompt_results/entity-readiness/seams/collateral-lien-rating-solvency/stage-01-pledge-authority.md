# Stage 1 — Pledge authority

Verifies pledged collateral value comes from real pledged assets in state, never a caller value.

| Claim | Evidence | Class |
|---|---|---|
| Pledge tool exposed with aliases | `tools/registry/finance-credit.ts#pledge_collateral:678`; `record_collateral_pledge:1183` forwards via `creditAliasInvoke:83` | source-verified |
| Caller value ignored | `:697-704` records `collateralValueCents`/`collateral_value_cents` in `ignoredArgs`; `:705` calls `resolveCollateralValueCents(state, collateralId)` | source-verified |
| Unknown asset fails closed | `:709-720` returns `UNKNOWN_COLLATERAL` when the id does not resolve to a real machine/structure/lot | source-verified |
| One pledge recorded | `recordCollateralPledge(applications, collateralId)` with `alreadyPledged` disclosed (`:721-757`) | source-verified |
| Value stored under state key | `[collateralValueKey(collateralId)]: collateralValueCents` in `programsState.funds` (`:723-726`) | source-verified |

**Trace:** `pledge_collateral` → `resolveCollateralValueCents(state)` → applications marker + funds key → `lienSaleGuard` and borrowing base.
**Verdict:** PASS.
