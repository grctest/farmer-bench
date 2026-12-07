# Findings and fixes - warehouse receipt collateral

All findings are **source-verified**; no dispatcher probe was run.

## F-71-1 - Pledging does not change borrowing capacity; the warehouse receipt alone does

- **Severity:** High (advertised capability materially misleading)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/lender.ts:233` (`eligibleCollateralFromState`),
  `:308` (`borrowingBaseFromState`); pledge result `src/farmbench/tools/registry/finance-credit.ts:819`
- **Why it matters:** the borrowing base iterates inventory lots with a warehouse receipt, not
  pledged lots. Once a receipt is filed, pledging adds no advance; the pledge is a lien record
  plus a headroom readout. The tool result advertises `borrowingHeadroomCents`, implying the
  pledge created credit.
- **Fix:** either make the pledge the collateral event (receipted grain enters the base only
  while pledged and unreleased), or relabel the pledge as a lien memo and remove pledge-derived
  headroom claims.
- **Regression scenarios:**
  - Positive: receipt + pledge raises the operating-line limit by `value x advance`.
  - Negative: a second pledge of the same lot changes the limit by zero; released collateral
    contributes zero.

## F-71-2 - `pay_off_lien` pays the whole operating line for one collateral and can be free

- **Severity:** Medium (hidden state / economic friction)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/finance-credit.ts:955-1064`
- **Why it matters:** the payoff amount is `accountBalanceCents(ledger, 'operating_loan')`
  regardless of which collateral is named. When that balance is zero, a payoff artifact is still
  recorded (`alreadyPaid: true`), so a pledged lot can be released without any payment while
  term loans remain outstanding.
- **Fix:** scope payoff to the secured balance for the collateral (or require a positive
  operating-line balance and a per-collateral payoff record). Do not stamp an artifact when
  nothing was paid and secured debt remains.
- **Regression scenarios:**
  - Positive: a nonzero operating line is paid and the named collateral is released.
  - Negative: with zero operating line but an outstanding term loan, `pay_off_lien` refuses to
    issue an artifact.

## F-71-3 - NAV is lien-agnostic, so release/sale does not change a NAV bucket as expected

- **Severity:** Medium (mechanic only partially implemented)
- **Evidence class:** source-verified
- **Location:** `lat.md/scoring.md#NAV and outcomes` (LC-16); `src/farmbench/engine/scoring.ts#computeNav`
- **Why it matters:** pledged and released grain carry identical NAV. The only NAV movement is
  from the eventual sale (inventory down, cash/profit up). An agent expecting the release to move
  NAV sees no change.
- **Fix:** document that liens change recovery priority only; if an audit view is required, add an
  excluded memo bucket rather than changing totals.
- **Regression scenarios:**
  - Positive: pledge + release leaves NAV unchanged.
  - Negative: a sale after release moves inventory to cash exactly once.

## F-71-4 - A warehouse receipt can be filed for any existing lot, not only stored grain

- **Severity:** Medium (hidden eligibility)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/lender.ts:169-189`
- **Why it matters:** `recordWarehouseReceipt` checks only that the lot id exists. Any inventory
  lot becomes collateral-eligible; there is no storage-structure or commodity check and the
  marker never expires.
- **Fix:** require a grain/oilseed lot in a real storage structure; stamp issuer/date and
  re-validate on each borrowing-base read.
- **Regression scenarios:**
  - Positive: stored grain in a bin can be receipted and pledged.
  - Negative: a non-grain lot (or a lot not in storage) is refused.

## F-71-5 - `LIEN_LOCK_MODE` is a stale memo-only descriptor

- **Severity:** Low (documentation drift)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/transaction-friction.ts:376-389`
- **Why it matters:** the constant reports `memo_only` and `enforced: false` while `lienSaleGuard`
  is enforced across spot, forward, Night close and many registry outlets. Agents reading the
  descriptor will under-estimate the lock.
- **Fix:** update or delete the descriptor.

## F-71-6 - Collateral orientation is hidden until the first pledge

- **Severity:** Low (agent friction)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe.ts:2876-2882`
- **Why it matters:** `lenderObservation` returns `undefined` with no pledge, breach or default,
  even when receipted grain already qualifies for the borrowing base.
- **Fix:** publish the readout whenever receipted grain exists.
