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

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **pledge authority**, the current source is fully functional at the source-wiring level: `engine/credit.ts#lenderStandingTermFactor/#emergencyMicroDistressReason`, `engine/lender.ts#lienSaleGuard/#hasWarehouseReceipt`, `engine/reputation.ts#regulatorStandingView`, `engine/scoring.ts#computeNav`. The entity-level caveat (CLN-01 (Overdraft distress fee compounds nightly)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
