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

Re-verified: `eligibleCollateralFromState` (`lender.ts:233-242`) still counts lots by warehouse
receipt only, and `borrowingBaseFromState` (`:308-310`) derives from it; the pledge result still
advertises `borrowingHeadroomCents` (`finance-credit.ts:819-822`) (source-verified).

Fix assessment: **Needs improvement** - making the pledge the collateral event changes the
borrowing base for every receipted-but-unpledged lot, which also feeds credit approval
(`finance-credit.ts:354`), lender status and the F-71-6 observation; it needs an invariant
(no lot contributes twice; released collateral contributes zero) and a migration for existing
receipts. The relabel-only option is regression-free. Negative regression: a receipted lot with no
pledge still contributes zero after the change.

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

Re-verified: payoff is `accountBalanceCents(ledger, 'operating_loan')` regardless of collateral
(`finance-credit.ts:990`), and a zero balance still writes the payoff artifact with
`alreadyPaid: true` (`:995-1012`) (source-verified).

Fix assessment: **Needs improvement** - there is no per-collateral secured balance to scope to:
the operating line is one ledger account and term loans are separate liabilities that may be
secured by other assets. Demanding that all term debt be zero would block legitimate releases.
Improved fix: record the paid amount per collateral, require either a positive operating-line
payment or an explicit zero-balance attestation that names the remaining secured debt, and keep
the term-loan/NAV reconciliation (the current code deliberately pays principal only,
`finance-credit.ts:987-989`).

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

Re-verified: `scoring.ts:14-15` still documents liens as intentionally agnostic (LC-16) and NAV
does not read `programsState.funds`, so release moves no bucket (source-verified).

Fix assessment: **Valid as written** - documentation plus an excluded memo bucket has no
regression on totals.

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

Re-verified: `recordWarehouseReceipt` (`lender.ts:169-189`) still checks only that the lot id exists (`:176-179`) (source-verified).

Fix assessment: **Needs improvement** - eligibility is read from the marker alone
(`lender.ts:237-242`), so validating only at record time is not enough: a lot moved out of storage,
or a zero-quantity lot, stays eligible. Validate in both `recordWarehouseReceipt` and
`eligibleCollateralFromState`, and keep the existing receipt idempotent for a lot that remains
valid. Check the opening inventory before requiring a storage structure, or the standard farm may
lose collateral it has today.

## F-71-5 - `LIEN_LOCK_MODE` is a stale memo-only descriptor

- **Severity:** Low (documentation drift)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/transaction-friction.ts:376-389`
- **Why it matters:** the constant reports `memo_only` and `enforced: false` while `lienSaleGuard`
  is enforced across spot, forward, Night close and many registry outlets. Agents reading the
  descriptor will under-estimate the lock.
- **Fix:** update or delete the descriptor.

Re-verified: `LIEN_LOCK_MODE = 'memo_only'` and `describeLienLock().enforced = false`
(`transaction-friction.ts:376-389`) while `lienSaleGuard` is called from 17 live sites
(including `market-system.ts:1425` and `marketing-contracts.ts:1129`) (source-verified).

Fix assessment: **Needs improvement** - the descriptor's comment deliberately distinguishes a
tool-layer guard (which exists) from a hard Night lock (which does not). Deleting it loses that
distinction; better to publish `enforcedAt: 'tool-layer'` plus the guard-outlet list, keeping
`memo_only` for the lock itself.

## F-71-6 - Collateral orientation is hidden until the first pledge

- **Severity:** Low (agent friction)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/observe.ts:2876-2882`
- **Why it matters:** `lenderObservation` returns `undefined` with no pledge, breach or default,
  even when receipted grain already qualifies for the borrowing base.
- **Fix:** publish the readout whenever receipted grain exists.

Re-verified: `lenderObservation` still returns `undefined` when there is no pledge, breach or
default (`observe.ts:2876-2882`), even though `receiptedGrainCents` is computed at `:2888`,
`:2904` (source-verified).

Fix assessment: **Valid as written** - publishing whenever `receiptedGrainCents > 0` adds a
read-only field and changes no totals.

## New findings (enhancement pass)

## NEW-01 - A pending pledge does not reserve the lot and is converted to a pledge even if the lot is gone

- **Severity:** Medium (collateral bypass / hidden state)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/finance-credit.ts:460-482` (records
  `collateral_pledge_pending:<scheduledId>:<collateralId>` without resolving the asset);
  `src/farmbench/engine/lender.ts:653-681` (pending markers) and `:815-825` (guard matches only
  `collateral_pledge:`); `src/farmbench/engine/finance.ts:771-788` (disbursement converts pending to
  pledge without re-checking the lot).
- **Why it matters:** between credit approval and disbursement the named collateral is not yet
  pledged, so `lienSaleGuard` allows the sale. At disbursement the loan is issued and the pledge
  marker is stamped regardless of whether the asset still exists - the agent keeps the sale
  proceeds and the loan, and the lender's security is a marker on a gone lot.
- **Fix:** resolve and reserve the collateral when the pending pledge is recorded (or write the
  real pledge immediately), make the sale guard treat pending markers as pledged, and at
  disbursement cancel the credit if the collateral no longer resolves.
- **Regression scenarios:**
  - Positive: selling the lot named as pending collateral is refused until the disbursement
    settles or the request is cancelled.
  - Negative: a normal disbursement with the collateral intact is unchanged and clears the pending
    marker exactly once.

## Enhancement pass summary

| ID | Original severity | Disposition |
| --- | --- | --- |
| F-71-1 | High | Confirmed (fix: needs improvement) |
| F-71-2 | Medium | Confirmed (fix: needs improvement) |
| F-71-3 | Medium | Confirmed (fix: valid) |
| F-71-4 | Medium | Confirmed (fix: needs improvement) |
| F-71-5 | Low | Confirmed (fix: needs improvement) |
| F-71-6 | Low | Confirmed (fix: valid) |
| NEW-01 | - | New (Medium) |

Counts: confirmed 6, corrected 0, invalidated 0, superseded 0, needs-runtime 0, new 1.
