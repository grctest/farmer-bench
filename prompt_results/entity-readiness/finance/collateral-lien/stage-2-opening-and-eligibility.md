# Stage 2 — Opening and eligibility

## Scope

Verify that the opening tool checks the published eligibility and capacity gates, charges or credits cash once, records the position with a unique id and dates, and that a rejected opening posts nothing.

## Complete trace

| Layer | Implementation | Evidence |
|---|---|---|
| Public action | `record_warehouse_receipt` (`finance-credit.ts:1676`) files the loan-eligible receipt for a real inventory lot; `pledge_collateral` (`:957`) opens the pledge; `record_collateral_pledge` (`:1723`) forwards to the same handler via `creditAliasInvoke` (`:105`). | `source-verified` |
| Eligibility predicate | `pledge_collateral` reads `collateralId` / `collateral_id`; if a stored lot, requires `hasWarehouseReceipt(applications, id)` (`lender.ts:172`); `resolveCollateralValueCents` (`lender.ts:774`) returns `null` for a missing/zero asset and for a lot without a receipt; a lot also passes `collateralOutletLotDecision` (`lender.ts:208`) which applies the fuel and food-safety outlet gates. | `source-verified` |
| Capacity | Only one pledge marker per id (`isCollateralPledged`, `lender.ts:672`); re-pledge is idempotent. Headroom is `min(pledgedCollateralHeadroomCents, pledgedCollateralValueCents)` (`finance-credit.ts:1041`). `COLLATERAL_ADVANCE_PCT = 60` bounds the borrowing base. | `source-verified` |
| Cash | Opening a pledge: no ledger posting, no cash change, no receivable. `record_warehouse_receipt`: no fee, no cash. This is the intended non-cash state mutation. | `source-verified` |
| Persistence | `programsState.applications` gains `collateral_pledge:<id>` (and `collateral_secured:<id>:<loanId>` only when `loanId` names an existing term loan); `funds` gains `collateral_value:<id>` rebuilt through `deriveCollateralFunds` (`lender.ts:841`). Unique ids are the caller's existing asset id plus a monotonic `credit_request_seq` in funds and a notice id. | `source-verified` |
| Rejection path | All rejection branches return the unmodified `state` (until a later mutation branch is reached): `VALIDATION_ERROR` (missing id), `INELIGIBLE_COLLATERAL` (receipt missing, `enablingTool: record_warehouse_receipt`), `UNKNOWN_COLLATERAL` (non-resolving asset). | `source-verified` |
| Idempotency | Existing pledge returns `alreadyPledged: true` and the same state-level markers; a second pledge without a payoff still blocks sales. | `source-verified` |
| Dates | No pledge date is persisted. | `source-verified` |

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Opening tool exists, registered once, reachable | Pass | `source-verified` |
| Published eligibility gate enforced (receipt + resolvable asset + outlet gate) | Pass (with LIEN-09/13 caveats) | `source-verified` |
| Cash charged/credited once | Pass — none moves; no mint | `source-verified` |
| Position recorded with unique id | Pass — asset id is the record id; notice/sequence unique | `source-verified` |
| Position recorded with a date | **Fail — LIEN-14** | `source-verified` |
| Rejected opening posts nothing | Pass | `source-verified` |
| No cash mint on rejected opening | Pass | `source-verified` |
| Warehouse receipt restricted to stored grain | **Fail — LIEN-09** | `source-verified` |

## Findings in this stage

- **LIEN-09 (Low)** — `recordWarehouseReceipt` (`lender.ts:181`) accepts any inventory lot, including finished goods, eggs or fish, so the receipt gate is not grain-specific and the `grainWithReceiptsCents` bucket can include non-grain lots.
- **LIEN-11 (Low)** — `pledge_collateral` echoes the caller's invalid `loanId` in the success `data` even when it is listed in `ignoredArgs` and not bound.
- **LIEN-13 (Low)** — a refused/contaminated lot returns `UNKNOWN_COLLATERAL` ("must resolve to a real machine, structure or lot") rather than a specific ineligible code.
- **LIEN-14 (Low)** — no pledge date is persisted, so the opening has no date trail.

