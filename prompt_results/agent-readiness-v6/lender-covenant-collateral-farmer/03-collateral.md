# Stage 3 — Collateral pledges, releases, and lien sale guards

**Stage verdict:** Partially functional. The main path is live: state-derived collateral values, warehouse-receipt gating for stored lots, pledge/payoff/release idempotence, borrowing-base headroom, and all-outlet lien refusals are present. The explicit pledge surface cannot resolve livestock even though it advertises livestock, the published borrowing base omits active pledged headroom after a pledge, and the warehouse-receipt tool accepts any inventory lot rather than only stored grain.

## Collateral matrix

| Surface | Exact registration/schema | Handler and engine mutation | Persistence / invariants | Observation and lien gates | Evidence |
| --- | --- | --- | --- | --- | --- |
| `pledge_collateral` | `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`; finance, phase `M/A/E`; reads `collateralId` / `collateral_id`, optional `loanId`; ignores caller `collateralValueCents` | `src/farmbench/tools/registry/finance-credit.ts` handler; calls `resolveCollateralValueCents`, `isCollateralPledged`, `recordCollateralPledge`, `deriveCollateralFunds`, `pledgedCollateralHeadroomCents` | Writes `collateral_pledge:<id>` and optional `collateral_secured:<id>:<loanId>`; writes derived `collateral_value:<id>` in funds; emits `COLLATERAL_PLEDGED` | Duplicate pledge is idempotent; wrong or zero collateral returns `UNKNOWN_COLLATERAL`; stored lot requires warehouse receipt | source-verified |
| `release_lien` | `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`; finance, `M/A/E`; reads `collateralId` | Calls `isCollateralPledged`, `collateralSecuredLoanId`, `hasLienPayoff`, `recordLienRelease`; requires secured-loan balance zero or an operating-line payoff artifact | Writes `lien_release:<id>`, clears collateral-sale markers, rebuilds funds via `deriveCollateralFunds`, emits `LIEN_RELEASED` | Refuses `NOT_PLEDGED` and `PAYOFF_REQUIRED`; a released asset re-enters the unpledged borrowing base while it remains in inventory | source-verified |
| `pay_off_lien` | `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`; finance, `M/A/E`; reads `collateralId` | If bound to a term loan, calls `repayTermLoan`; otherwise pays the ledger `operating_loan` principal, writes `lender_payoff:<id>`, and calls `syncDebt` | Posts balanced operating-loan/cash or term-loan/cash entries; sets payoff marker; returns `release_lien` as the next action | Refuses insufficient cash; if bound term loan is still open, requires its repayment first | source-verified |
| `record_warehouse_receipt` | `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`; finance, `M/A/E`; reads `lotId` | Calls `recordWarehouseReceipt(state, lotId)` | Writes `warehouse_receipt:<lotId>`; idempotent if already filed | Required for stored-lot collateral in `pledge_collateral` and `resolveCollateralValueCents` | source-verified |
| `borrow_operating_line` headroom use | `src/farmbench/tools/registry/finance.ts#financeToolEntries`; finance, `M/A/E`; reads `amountCents`, optional `consent` | Calls `pledgedCollateralHeadroomCents(deriveCollateralFunds(state))`; draws through `borrowOperatingLine` | Both checks include pledged headroom, but only the persisted package limit if filed | Does not publish the combined effective ceiling in `get_lender_status` | source-verified |

## Asset truth and eligibility

`src/farmbench/engine/lender.ts#eligibleCollateralFromState` derives:

- unpledged stored grain with a live warehouse receipt, through `collateralOutletLotDecision`;
- ledger `prepaid_expenses`;
- owned land market value less parcel mortgage;
- livestock herds carrying an identification tag, by herd `valueCents`;
- current-year non-failed, non-mature growing crops matched to active crop policies, by insured acres × APH × coverage × projected price.

`eligibleCollateralCents` sums those buckets, and `collateralAdvanceCents` applies the 60% `ADVANCE_RATE_PCT`. This is the state-derived source for `borrowingBaseFromState`.

The design note that `M-43-1` (livestock and insured-crop collateral missing) does not reproduce is supported: both buckets are present and source-derived. **Source-verified.**

### LCF-10 — Livestock pledge is advertised but unresolved

`resolveCollateralValueCents` searches only `state.machinery.machines`, `state.structures`, and `state.inventory`. It has no livestock branch. `pledge_collateral`'s description promises "grain, equipment or livestock collateral", and `eligibleCollateralFromState` includes tagged herds in the borrowing base. A caller cannot explicitly pledge a herd by id; it gets `UNKNOWN_COLLATERAL`. This is a **Low** description/implementation mismatch, source-verified. It does not prevent the herd from contributing to the base, because the base reads it directly.

### LCF-12 — Headline borrowing base hides pledged headroom

After a pledge, `eligibleCollateralFromState` excludes a pledged lot from the unpledged grain bucket. `borrow_operating_line` compensates by adding `pledgedCollateralHeadroomCents`, but `get_lender_status` reports only the unpledged `borrowingBaseCents`, and its `lineLimit` is computed from that unpledged base. The readout does list `pledgedCollateral`, but it does not publish a combined "effective draw ceiling" field. This is a **Low** observability defect, source-verified, and can mislead an agent into thinking a pledge reduced its borrowing capacity.

### Warehouse-receipt scope

`recordWarehouseReceipt` validates only that the lot id exists. `resolveCollateralValueCents` then accepts any lot with a receipt whose outlet decision permits it, including non-grain products such as hay, oilseed, or processed goods. The tool description promises a stored grain lot. The identified gate is late and broad, rather than grain-specific. This is a **Low** collateral-scope drift; the next proposed fix is to require a grain product and a valid storage location before stamping a receipt.

## Pledged-sale gates

The single departure query is `src/farmbench/engine/lender.ts#lienSaleStatusForLot`, which composes `lienSaleGuard` and `hasLienPayoff`/`hasLienRelease` into `{ pledged, payoffReady, releaseRequired, saleBlocked, code, enablingTool }`. Source inspection confirms the following outlets call a lien guard or the settlement guard:

- spot, direct, contract, elevator, specialty, and market-channel sales (`src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `markets-tool-sell-spot.ts`, `markets-specialty.ts`, `market-channels.ts`, `logistics.ts#logisticsToolEntries`);
- livestock-product and fish outlets (`src/farmbench/engine/animal-enterprises.ts#fishLienSaleGuard`, `markets.ts` and `market-channels.ts`);
- donations and forced-sale disposals (`src/farmbench/engine/community.ts#donationOutletDecision`, `src/farmbench/tools/registry/community.ts#donate`, `market-channels.ts`);
- structures and machinery sales/auctions (`structures.ts`, `machinery.ts`, `machinery-auction.ts`, `diversification.ts`);
- leased/land sale paths and post-harvest / value-added outlets (`leases.ts`, `postharvest.ts`, `value-added-processing.ts`, `perennial-blocks.ts`).

The shared tool-layer guard is `src/farmbench/tools/settlement-guard.ts#lotSettlementGuard`, which checks food safety, graded-lot state, byproduct status, and the lien before booking a payment. This is **source-verified**; no outlet was found that consumes a pledged lot without a lien check.

## Gate assessment

| Gate | Result | Reason |
| --- | --- | --- |
| Exposed | Pass | Pledge, release, payoff, receipt, and borrow tools have reachable finance entries; schema keys support core arguments. |
| Reachable | Partial | Stock, cash, and phase conditions surface enabling tools; livestock cannot be explicitly pledged because no resolver branch exists. |
| Executed | Pass | Dispatcher routes to real handlers; callers can mutate state; handler errors are structured. |
| Effective | Pass for grain/equipment/structure | Value is asset-derived; pledge/payoff/release changes headroom and the lien release re-enters the unpledged base. |
| Observable and recoverable | Partial | Lien refusal codes and `pay_off_lien`/`release_lien` hints are present; combined draw capacity and livestock pledge support are not. |
| Settled and durable | Pass | Pledge, payoff, and release markers persist in `programsState`; derived funds rebuild from state; no duplicate cash posting on replay. |
| Repeatable and economical | Partial | Repeat pledge/release paths are idempotent in the common case; no runtime probe was run and livestock support is absent. |

## Evidence class

All claims in this file are **source-verified**. No runtime probe was performed.
