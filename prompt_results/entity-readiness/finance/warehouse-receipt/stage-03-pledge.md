# Stage 3 — Pledge — warehouse receipt

Verdict: **Functional for generic collateral; receipt-specific eligibility missing**. `recordCollateralPledge` is idempotent and a duplicate does not re-credit the base, but the resolver does not require a live receipt. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Prefix and idempotent recorder | source-verified | `lender.ts#COLLATERAL_PLEDGE_PREFIX:427`, `#recordCollateralPledge:508-514` | present |
| Duplicate pledge discloses `alreadyPledged` | source-verified | `finance-credit.ts#pledge_collateral:729-753` | present |
| No receipt check on lot id | source-verified | `resolveCollateralValueCents:572-590` | WR-02 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `pledge_collateral` / `record_collateral_pledge` |
| Exact schema | canonical keys present; alias gap (LIEN-04 in collateral pack) |
| Registration / availability | finance domain, M/A/E |
| Handler | resolves asset value, records pledge, computes headroom |
| Engine mutation | applications marker + collateral_value fund key |
| Scheduler/Night caller | pending-pledge settlement |
| Persisted state / invariants | pledge prefix uniqueness |
| Observation / alert | `COLLATERAL_PLEDGED` notice |
| Ledger / NAV settlement | headroom only, no cash post |
| Exact source symbols | `pledge_collateral`, `recordCollateralPledge` |
| Evidence class | source-verified |

## Findings raised here
WR-02 (High, source-verified, open): gate `pledge_collateral` on a live receipt for lot collateral, rejecting un-receipted lots with a specific code.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. WR-03 (guard omits enablingTool / crop-key fallback) and WR-04 (no receipt observation view) remain Low/Medium. Post-remediation context: WR-01 — `lender.ts#eligibleCollateralFromState` derives receipted grain from live receipts. Current authoritative symbols: `src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `src/farmbench/engine/lender.ts#resolveCollateralValueCents`, `src/farmbench/engine/lender.ts#pledgedSaleAllowed`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
