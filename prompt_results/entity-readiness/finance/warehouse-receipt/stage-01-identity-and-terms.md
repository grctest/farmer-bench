# Stage 1 — Identity and terms — warehouse receipt

Verdict: **Not supported**. `grainWithReceiptsCents` is the total ledger `inventory` account balance; no receipt record or state-bound receipt value exists. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `grainWithReceiptsCents` is total inventory | source-verified | `engine/lender.ts#eligibleCollateralFromState:143-163` (`accountBalanceCents(state.ledger,'inventory')`) | reproduces WR-01 |
| No warehouse-receipt state field | source-verified | grep `warehouse.?receipt` in engine | reproduces WR-01 |
| Elevator settlement receipt is a different artifact | source-verified | `elevator.ts:1108` (lot/crop keyed settlement receipt) | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_lender_status`, `pledge_collateral` |
| Exact schema | `collateralId`/`collateral_id` admitted on canonical tools |
| Registration / availability | finance domain, M/A/E for pledge |
| Handler | derives value from ledger inventory account, not a receipt id |
| Engine mutation | pledge markers only |
| Scheduler/Night caller | pending-pledge settlement |
| Persisted state / invariants | `COLLATERAL_PLEDGE_PREFIX` |
| Observation / alert | pledgedCollateral rows |
| Ledger / NAV settlement | headroom only |
| Exact source symbols | `eligibleCollateralFromState`, `grainWithReceiptsCents` |
| Evidence class | source-verified |

## Findings raised here
WR-01 (High, source-verified, open): add a state-bound receipt record and derive `grainWithReceiptsCents` from receipted lots only.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. WR-03 (guard omits enablingTool / crop-key fallback) and WR-04 (no receipt observation view) remain Low/Medium. Post-remediation context: WR-01 — `lender.ts#eligibleCollateralFromState` derives receipted grain from live receipts. Current authoritative symbols: `src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `src/farmbench/engine/lender.ts#resolveCollateralValueCents`, `src/farmbench/engine/lender.ts#pledgedSaleAllowed`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
