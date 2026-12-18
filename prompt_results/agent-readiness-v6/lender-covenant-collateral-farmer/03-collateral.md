# Stage 3 — Collateral (`pledge_collateral`, `release_lien`, `pay_off_lien`, `borrow_operating_line`, `request_credit collateralId=...`)

**Gate result:** Fully functional for the core pledge/payoff/release/lien-sale loop; Partial where a caller-supplied `collateralId` at credit application is unvalidated. No runtime probe; all claims **source-verified**.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| Exposed | ✔ | `pledge_collateral` (`finance-credit.ts:781`), `release_lien` (`:898`), `pay_off_lien` (`:998`), `record_warehouse_receipt` (`:1362`), aliases `record_collateral_pledge`/`record_lien_release` (`:1409`, `:1421`) forwarding via `creditAliasInvoke` (`:98`); `borrow_operating_line` (`finance.ts:367`) | source-verified |
| Reachable | ✔ | All phase `M/A/E`; no `available`/`prerequisite` gate; `record_warehouse_receipt` is the enabling tool for a stored lot (`finance-credit.ts:825`) | source-verified |
| Executed | ✔ | `resolveCollateralValueCents` (`lender.ts:706`) derives value from real machine/structure/receipted lot; `recordCollateralPledge` (`:637`), `recordLienPayoff` (`:697`), `recordLienRelease` (`:794`) are idempotent; `deriveCollateralFunds` (`:773`) rebuilds funds from live markers | source-verified |
| Effective | ✔ partial | `pledgedCollateralHeadroomCents` (`credit.ts:992`) = 60% of active `collateral_value:` funds; `borrowOperatingLine` (`finance.ts:274`) enforces `debt + amount ≤ operatingLine + headroom`; **but** `request_credit` writes pending pledge without validating the id → [PLEDGE-01] | source-verified |
| Observable | ✔ | `get_lender_status` publishes `pledgedCollateral` with value/source/payoff/release flags, `payoffReadyIds`, `releasedLienIds`, borrowing base (`finance.ts:1647-1763`); `lienSaleStatusForLot` states `saleBlocked`/`enablingTool` (`lender.ts:893`) | source-verified |
| Settled | ✔ | Draw posts `cash`/`operating_loan` (`finance.ts:291-304`); payoff posts `operating_loan`/`cash` and `syncDebt` (`finance-credit.ts:1083-1111`); NAV is lien-agnostic — `scoring.ts` has no collateral-value reference (grep: no matches) and the pledged lot is measured once (scoring.md §NAV and outcomes) | source-verified |
| Repeatable | ✔ | Duplicate pledge/release keep marker lists idempotent and recompute funds; guards fail safely (`NOT_PLEDGED`, `PAYOFF_REQUIRED`, `INELIGIBLE_COLLATERAL`, `UNKNOWN_COLLATERAL`, `LOAN_LIMIT_EXCEEDED`); notices duplicate on repeat → [IDEM-01] | source-verified |

## Asset-derived value, not caller value

- `pledge_collateral` ignores `collateralValueCents`/`collateral_value_cents` (echoed in `ignoredArgs`, `finance-credit.ts:800-807`) and resolves value only via `resolveCollateralValueCents` (`finance.ts:830`). A stored lot needs a live warehouse receipt (`finance-credit.ts:808-829`); `recordWarehouseReceipt` requires a real inventory lot (`lender.ts:178-198`). Contaminated/grade-held lots and diesel pledge at zero through `collateralOutletLotDecision` (`lender.ts:205-235`, `collateralOutletLotDecision` called at `:246` and `:735`).
- `eligibleCollateralFromState` (`lender.ts:238-311`) derives grain receipts, insured growing crops (from crop stands + active policies), prepaid expenses, owned-land equity and livestock with animal tags from state — confirming the historical M-43-1 lead **does not reproduce**.
- Borrowing base = 60% of eligible collateral (`ADVANCE_RATE_PCT = COLLATERAL_ADVANCE_PCT/100 = 0.6`, `lender.ts:55`; `collateralAdvanceCents`, `:339`). `eligibleCollateralFromState` is the authority used by readouts (`borrowingBaseFromState`, `:314`).

## Pending pledges and headroom

- `request_credit` records `recordPendingPledge(applications, scheduledId, collateralId)` (`finance-credit.ts:500-514`); `settleDueCreditDisbursements` converts it to a real `collateral_pledge:<id>` marker at disbursement (`finance.ts:998-1015`) and clears `credit_<id>_` funds keys once (`:1016-1019`).
- **Defect:** neither path validates that `collateralId` resolves to a real asset ([PLEDGE-01]). No `collateral_value:` funds key is created by the pending path, so headroom is not minted, but a phantom pledge marker is persisted.

## Duplicate pledges / releases and lien-sale parity

- `recordCollateralPledge` returns a copy when already pledged (`lender.ts:644-647`); `recordLienRelease` requires an existing pledge and a posted payoff and is idempotent (`:794-816`). The handlers re-emit notices on repeat ([IDEM-01]).
- All-outlet lien parity is source-verified: `lienSaleGuard`/`lienSaleStatusForLot` are consumed by spot, specialty, market channels, elevator/logistics, machinery, machinery-auction, structures, leases, manure/bulk-lot, perennial, co-op/marketing-contract, animal/fish and power-export paths (callers listed in `tools/registry/markets.ts:208,764,1006`, `markets-tool-sell-spot.ts:233`, `markets-specialty.ts:947`, `market-channels.ts:715,766,818,1010`, `logistics.ts:1484`, `machinery.ts:1489`, `machinery-auction.ts:192,456`, `structures.ts:230`, `leases.ts:1059`, `manure.ts:90`, `perennial-blocks.ts:1182,1353`, `diversification.ts:82-120`, `crop-animal-expansion.ts:672`, `animal-enterprises.ts:1559`, `market-system.ts:1561`, `marketing-contracts.ts:1187`). The shared decision derives the `enablingTool` (`pay_off_lien` until payoff, then `release_lien`) in `lienSaleDecision` (`lender.ts:856-871`), so the badge and refusal cannot disagree.
- `LIEN_LOCK_MODE` stays `memo_only` (`transaction-friction.ts:359-374`): default-settlement liens are memoed, explicitly pledged collateral is refused at the tool layer, unpledged lots are never blocked.

## Recovery path

`pledge_collateral` → (if need to sell) `pay_off_lien` (posts payoff artifact; free when operating principal is zero, `finance-credit.ts:1047-1065`) → `release_lien` → sale succeeds. Every refusal names the next enabling tool; no destructive rollback. Source-verified.

Fixes & regressions: see [findings-and-fixes.md](findings-and-fixes.md) for PLEDGE-01, IDEM-01.
