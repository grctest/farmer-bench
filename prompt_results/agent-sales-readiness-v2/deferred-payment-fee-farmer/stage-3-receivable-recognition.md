# Stage 3 - Receivable recognition

Question: does the sale book a state-derived receivable net of the live fee once, rather
than booking gross and deducting later?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Delivery sale | `deliverForwardContract` | `sellSpotLot(..., contract.type === 'deferred_pay' ? 'receivables' : 'cash', ...)` | `src/farmbench/engine/marketing-contracts.ts:1258-1300` |
| Receivable accumulation | delivery loop | `receivableCents += sale.revenueCents` | `src/farmbench/engine/marketing-contracts.ts:1294-1300` |
| Persisted receivable | contract update | `receivableCents`, status `pending_payment` | `src/farmbench/engine/marketing-contracts.ts:1460-1475` |
| Recognition posting | `sellSpotLot` outlet | receivables debit instead of cash | `src/farmbench/engine/market-sale-paths.ts` (outlet switch); `src/farmbench/engine/markets.ts:826-870` |
| Fee deduction | none | no `deferredPayStorageFeeCents` in the chain | `src/farmbench/engine/marketing-contracts.ts:1258-1300` |
| Invariant | state integrity | `pending_payment` requires delivered == quantity, shortfall 0, receivable > 0, settlement non-null | `src/farmbench/engine/state/invariants.ts:1690-1726` |
| Re-delivery / rebook | contract status | delivered contract cannot be delivered again (status/remaining) | `src/farmbench/engine/marketing-contracts.ts:1230-1240` |

## What works

- The receivable is state-derived: it is the actual lot sale revenue from `sellSpotLot` at
  the contract price adjusted by grade and buyer standing, not a caller number
  (`marketing-contracts.ts:1260-1288`).
- It is booked once per delivery batch and persisted on the contract; the invariant set
  enforces the `pending_payment` shape (`delivered == quantity`, `receivable > 0`,
  `settlementCents` set) so a malformed pending state fails validation
  (`invariants.ts:1690-1726`).
- The deferred contract posts to `receivables` rather than `cash`, so the asset is
  recognized at delivery and the eventual collection credits the same account.

## What is broken or missing

- **The receivable is gross of the storage fee.** Because no fee is computed (stage 2),
  `receivableCents` is the full sale revenue; there is no net-of-fee booking and no
  separate fee line. The stage asks whether it books net "rather than booking gross and
  deducting later" - the answer is that it books gross and never deducts.
- **No deferral discount or risk adjustment.** The receivable is carried at par: the
  receivables bucket has a forced-liquidation haircut of `1`
  (`src/farmbench/engine/scoring.ts:1093`), and `deferredSaleClawbackCents` applies a
  20% settlement-risk discount only when a runner config supplies
  `deferredSaleExposureCents` (`src/farmbench/engine/scoring.ts:1611-1629`, `:1735-1741`;
  `src/farmbench/season/attempt.ts:136`, `:168`). Nothing derives that exposure from
  pending deferred contracts, so a year-end deferred receivable is worth face value in
  NAV even though it is unpaid and defaultable.
- **No fee/time disclosure in the settlement read**: `get_contract_settlement` shows
  `receivableCents` with no storage-fee or months-deferred line
  (`src/farmbench/tools/registry/quotes.ts:780-812`).

## Verdict for this stage

Partially functional: one state-derived receivable is booked once, but it is gross of the
never-charged fee and carried at par.

## Fixes

1. Persist `storageFeeCents` and `paymentMonths` on the contract at delivery and book
   `receivableCents = revenue - storageFee` (or post the fee at collection with a
   matching marketing debit).
2. Derive `deferredSaleExposureCents` from `pending_payment` receivables for terminal NAV,
   or document that exposure is operator-supplied only.
3. Show the fee and months in `get_contract_settlement`.

## Regression scenarios

- Positive: a deferred delivery books `receivable = sale revenue - storage fee`; the sum of
  fee + receivable equals the gross sale, and collection clears both accounts.
- Negative: delivering the same contract twice cannot add a second receivable.
