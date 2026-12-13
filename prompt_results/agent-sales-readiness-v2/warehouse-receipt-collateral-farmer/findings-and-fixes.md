# Findings and fixes - warehouse receipt collateral

All findings are **source-verified** against the current tree. No dispatcher probe was run
(runtime not re-probed); the fixed evidence setup would be seed `1`, current ruleset,
"standard diversified farm", 365 days.

Severity scale: Critical (money mint / state corruption), High (advertised capability dead,
materially misleading, economically exploitable), Medium (partial mechanic, hidden state,
material agent friction), Low (localized drift).

## F-71-01 - Pledged grain is counted twice against the draw ceiling; the persisted limit is stale

- **Severity:** High (borrowing capacity exceeds the intended advance)
- **Location:** `src/farmbench/engine/lender.ts:233-311` (`eligibleCollateralFromState`,
  `borrowingBaseFromState`), `src/farmbench/tools/registry/finance.ts:379-391`
  (`borrow_operating_line`), `src/farmbench/tools/registry/finance-credit.ts:692-707`
  (persists `lender_line_limit` from the same base).
- **Why it matters:** the borrowing base already advances 60% on every receipted lot,
  pledged or not. A draw then adds `pledgedCollateralHeadroomCents` - another 60% of the
  same pledged lot - on top of the persisted limit, which was itself sized from the base.
  The same collateral backs 120% of its advance value. Releasing a lien or losing a lot
  lowers live headroom but leaves the persisted limit untouched.
- **Fix:** exclude pledged (unreleased) lots from `eligibleCollateralFromState`, or stop
  adding headroom to a persisted limit derived from the same base; recompute the limit
  live on pledge/release.
- **Regression scenarios:**
  - Positive: one pledge raises the ceiling by exactly 60% of value, once.
  - Negative: a second pledge of the same id, or a release, leaves the persisted ceiling
    consistent with live collateral.

## F-71-02 - `sell_spot` guards one lot but can settle another

- **Severity:** High (central lien-lock invariant bypassed on the main grain outlet)
- **Location:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:222-240` (guard
  resolves the first lot of the crop) versus `:403-417` and `:752-776` (settlement selects
  a delivery-preferred lot and sells that id).
- **Why it matters:** with no `lotId`, if the first same-crop lot is unpledged and a later
  elevator/destination lot is pledged, `lienSaleGuard` passes and `sellSpotLot` consumes
  the pledged lot without a release. The stated rule "a pledged lot cannot be sold until
  the lien is released" fails on `sell_spot`.
- **Fix:** resolve the settlement lot once and run the guard on that exact id; never guard
  a fallback lot.
- **Regression scenarios:**
  - Positive: selling any pledged lot is refused with `SALE_REQUIRES_LIEN_RELEASE`.
  - Negative: an unpledged lot remains sellable while a different lot is pledged.

## F-71-03 - Several lot-consuming outlets never consult the lien gate

- **Severity:** High (pledged inventory can leave the farm without a release)
- **Location:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:477-1700`
  (`sellLivestockProduct`, no `lien` reference), `src/farmbench/tools/registry/community.ts:1380-1600`
  (`donate`), plus feed/seed consumption and processing paths. Receipts accept any lot:
  `src/farmbench/engine/lender.ts:169-189`.
- **Why it matters:** a warehouse receipt can be filed for an egg, milk or seed lot, which
  can then be pledged for borrowing headroom and sold or donated through outlets that do
  not call `lienSaleGuard`. Cash is realized while the lender's collateral is gone and the
  pledge marker remains. Only the crop/elevator/direct/forward/equipment outlets are
  guarded.
- **Fix:** enforce the lien status in the shared lot-consumption helper (or in each
  outlet) before inventory changes, and restrict warehouse receipts to stored grain.
- **Regression scenarios:**
  - Positive: a pledged egg lot is refused at `sell_product` with `SALE_REQUIRES_LIEN_RELEASE`.
  - Negative: an unpledged lot sells normally; a pledged grain lot donated is refused.

## F-71-04 - A pledge is not bound to a debt; release can follow a re-borrow

- **Severity:** Medium (lien is a stamp, not a security interest)
- **Location:** `src/farmbench/tools/registry/finance-credit.ts:795-804`, `:878-887`
  (`loanId` only echoed), `:1036-1061` (`pay_off_lien` pays the operating line, free when
  zero), `:912-937` (`release_lien` checks only markers).
- **Why it matters:** the pledge marker stores no loan. Any payoff of the operating line
  (or none, when the line is zero) authorises release, and since the pledge headroom is
  still counted after payoff the agent can re-borrow before releasing. One payoff also
  makes every other collateral id releasable at zero cost.
- **Fix:** persist the secured loan id on the pledge, require that loan's payoff at
  release, and re-check the debt at release time.
- **Regression scenarios:**
  - Positive: release is refused until the named loan balance is zero.
  - Negative: paying off the operating line does not release a pledge tied to a term loan.

## F-71-05 - Warehouse receipt has no lifecycle and does not establish stored grain

- **Severity:** Medium (eligibility is a caller-claimed marker)
- **Location:** `src/farmbench/engine/lender.ts:152-189` (`WAREHOUSE_RECEIPT_PREFIX`,
  `recordWarehouseReceipt`), `:233-306` (`grainWithReceiptsCents` sums any receipted lot).
- **Why it matters:** the receipt requires only an inventory lot. There is no storage
  structure requirement, no grain handling class, no warehouse identity, no fee, no
  expiry and no revocation. `grainWithReceiptsCents` is mislabeled when it includes eggs or
  seed, and a receipted lot that has been donated or sold simply disappears without any
  receipt state transition.
- **Fix:** require a stored grain/oilseed lot, record the warehouse/structure id, and
  revoke or re-derive the receipt when the lot is consumed.
- **Regression scenarios:**
  - Positive: a stored No. 1 corn lot is receipted and pledged at 60% of its value.
  - Negative: an unstored lot or a non-grain lot is refused at `record_warehouse_receipt`.

## F-71-06 - Machinery collateral ids are aliased: double pledge and unguarded sale

- **Severity:** Medium (collateral can be pledged twice or sold while pledged)
- **Location:** `src/farmbench/engine/lender.ts:709-719` (matches `machineId` or
  `equipmentId`), `src/farmbench/tools/registry/machinery.ts:1506-1510` (guard uses
  `machineId` only), `src/farmbench/tools/registry/machinery-auction.ts:183`, `:415`.
- **Why it matters:** pledging under `equipmentId` records a pledge the sale guard never
  sees; pledging under both ids double-counts headroom. Two machines of the same equipment
  model share one equipmentId, so one pledge can represent several assets and a sale of
  either is unguarded.
- **Fix:** canonicalize to `machine:<machineId>` (and `structure:<id>`, `lot:<id>`) for
  pledge, value and guard.

## F-71-07 - `LIEN_LOCK_MODE` rationale is stale and NAV priority is not implemented

- **Severity:** Low (documentation contradicts code)
- **Location:** `src/farmbench/engine/transaction-friction.ts:356-392`;
  `src/farmbench/engine/scoring.ts:1-15`; `src/farmbench/engine/fsa.ts`.
- **Why it matters:** the comment says a real lock needs a pledge writer that "does not
  exist", but `pledge_collateral` is exactly that writer; it also claims pledge priority is
  "handled by insolvencyRecovery", yet `fsa.ts` has no pledge/lien branch. An agent reading
  the design docs gets a wrong model of enforcement.
- **Fix:** update the lock rationale to list the real writers, and either implement
  pledged-collateral priority in recovery or correct the NAV comment.

## F-71-08 - Eligible collateral categories are not observable

- **Severity:** Low (orientation friction)
- **Location:** `src/farmbench/engine/lender.ts:233-306` (six buckets), only consumed as a
  total at `src/farmbench/engine/observe.ts:3314` and
  `src/farmbench/tools/registry/finance.ts:1409-1540`.
- **Why it matters:** an agent can see the total advance but not how much comes from
  receipted grain versus land equity or insured crops, so it cannot diagnose a missing
  receipt or plan which collateral to file.
- **Fix:** publish the `EligibleCollateral` breakdown in `get_lender_status`.

## Summary

| ID | Severity | Class |
| --- | --- | --- |
| F-71-01 | High | double-counted pledged grain / stale limit |
| F-71-02 | High | `sell_spot` guard/settlement mismatch |
| F-71-03 | High | unguarded sale/donation outlets + any-lot receipts |
| F-71-04 | Medium | pledge not bound to debt; release after re-borrow |
| F-71-05 | Medium | receipt has no lifecycle / not stored grain |
| F-71-06 | Medium | machinery collateral id aliasing |
| F-71-07 | Low | stale lien-lock rationale / NAV priority claim |
| F-71-08 | Low | eligible collateral breakdown unobservable |

Counts: Critical 0 · High 3 · Medium 3 · Low 2.
