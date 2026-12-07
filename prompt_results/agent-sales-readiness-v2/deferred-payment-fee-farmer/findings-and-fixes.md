# Findings and fixes - deferred payment fee

All findings are **source-verified**; no dispatcher probe was run.

## F-72-1 - The deferred-payment storage fee is never charged

- **Severity:** High (advertised capability dead)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/calibrated-finance.ts:107` (`deferredPayStorageFeeCents`);
  receivable booking `src/farmbench/engine/marketing-contracts.ts:1233`, `:1256`, `:1432`;
  collection `:835`
- **Why it matters:** the helper is exported but has no caller in `src/`. The deferred-pay path
  books the full sale revenue to `receivables` and later collects it in full. Waiting therefore
  costs nothing, and the published 5 cents/bu/month schedule is pure documentation. There is also
  no contract field for storage months, so the fee cannot even be quoted.
- **Fix:** derive the storage term from `paymentDay - deliveryDay`, persist it on the contract,
  compute the fee at delivery, and book `receivable = revenue - fee` with the fee posted to
  `marketing` (or deduct at collection). Ignore any caller fee argument.
- **Regression scenarios:**
  - Positive: a 3-month deferred payment of 1,000 bu books a 15,000-cent fee; cash + fee equals revenue.
  - Negative: a caller-supplied `storageFeeCents` is ignored and echoed; a post-Jan-1 payment is fee-free.

## F-72-2 - The buyer-default haircut is unreachable from the public surface

- **Severity:** High (advertised capability dead)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/marketing-contracts.ts:148`
  (`BUYER_DEFAULT_HAIRCUT_PCT`), `:836` (marker read), `:309` (marker clear)
- **Why it matters:** no workflow writes `buyer_default:<contractId>`; only collection reads it
  and an appeal clears it. The 50% haircut, blacklisting and write-off notices can only fire from
  pre-seeded state, so an ordinary run never prices buyer nonpayment.
- **Fix:** add a public buyer-default event/tool (or a seeded NPC default) that writes the
  marker, and surface the default history in standing.
- **Regression scenarios:**
  - Positive: a marked default pays 50% of the receivable once and blacklists the buyer.
  - Negative: an unmarked contract collects 100%; a second collection pass pays nothing.

## F-72-3 - Deferred-pay contracts carry no storage term or fee quote

- **Severity:** Medium (agent friction / hidden state)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/marketing-contracts.ts:645-680`
- **Why it matters:** even a correct fee helper has no inputs on the contract. The agent cannot see
  or plan the cost of a deferred sale.
- **Fix:** persist `storageMonths`/`storageFeeCents` and return them from signing and status.

## F-72-4 - The collection-delay branch is dead by calibration

- **Severity:** Medium (partial mechanic)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/marketing-contracts.ts:163`
  (`BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0`), `:909-928`
- **Why it matters:** `recoverableCents` is always zero, so no `collection` scheduled item is ever booked
  and `settleDueCollections` is unreachable in normal play despite being documented.
- **Fix:** calibrate a positive recovery rate, or delete the branch and its notices to avoid dead code.

## F-72-5 - Deferred collection runs in the evening pass, not the Night pass

- **Severity:** Low (documentation drift)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/marketing-contracts.ts:822`; caller
  `src/farmbench/engine/market-system.ts:435`
- **Why it matters:** `settleDueForwardContracts` and `settleDueCollections` both require
  `phase === 'evening'`, while `lat.md/finance-night.md` describes Night settlement. Behaviour is
  correct in the evening pass but the documented timing is wrong, and the contract status is not
  re-checked before collection.
- **Fix:** move collection into the Night composer or update the docs; re-check contract status.
