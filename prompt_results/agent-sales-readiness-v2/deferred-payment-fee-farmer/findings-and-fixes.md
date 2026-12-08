# Findings and fixes - deferred payment fee

All findings are **source-verified**; no dispatcher probe was run.

Enhancement pass (source re-verification, no probe): 5 confirmed, 0 corrected,
0 invalidated, 1 new. See the summary at the end.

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

Re-verified: `src/farmbench/engine/calibrated-finance.ts:107-120` is the only occurrence of
`deferredPayStorageFeeCents` in `src/farmbench`; booking at `marketing-contracts.ts:1233`,
`:1256`, `:1432`, collection at `:835-870` (source-verified).

Fix assessment: Valid as written. The caller must derive `paymentAfterJan1` explicitly
(e.g. `paymentYearIndex > deliveryYearIndex`), because `paymentDay` alone cannot express it.
Ship together with F-72-3's persisted term.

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

Re-verified: `marketing-contracts.ts:148`, `:151-153`, `:836-841`; marker clear
`:301-313`; the appeal tool is the only clearer (`market-channels.ts:314-322`) and no writer
exists (grep `buyer_default`/`buyerDefaultKey`). `lat.md/marketing-channels.md` already
documents that no workflow writes the marker, so the capability is known-dead rather than
silently dead (source-verified).

Fix assessment: Valid as written. Note `clearBuyerDefaultMarkers` wipes every marker for
that buyer, so decide whether one granted appeal should also clear markers on contracts not
yet collected.

## F-72-3 - Deferred-pay contracts carry no storage term or fee quote

- **Severity:** Medium (agent friction / hidden state)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/marketing-contracts.ts:645-680`
- **Why it matters:** even a correct fee helper has no inputs on the contract. The agent cannot see
  or plan the cost of a deferred sale.
- **Fix:** persist `storageMonths`/`storageFeeCents` and return them from signing and status.

Re-verified: `marketing-contracts.ts:645-680`, deferred fields `:666-672` (source-verified).

Fix assessment: Valid as written; it is the schema half of F-72-1 and should share one
change.

## F-72-4 - The collection-delay branch is dead by calibration

- **Severity:** Medium (partial mechanic)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/marketing-contracts.ts:163`
  (`BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0`), `:909-928`
- **Why it matters:** `recoverableCents` is always zero, so no `collection` scheduled item is ever booked
  and `settleDueCollections` is unreachable in normal play despite being documented.
- **Fix:** calibrate a positive recovery rate, or delete the branch and its notices to avoid dead code.

Re-verified: `marketing-contracts.ts:163` (`BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0`),
`:902-929` (a `collection` item is booked only when recoverable > 0); no other producer of
`collection` scheduled items exists (grep `kind: 'collection'`) (source-verified).

Fix assessment: Needs improvement. The doc comment at `:158-163` declares the permanent 50%
loss to be the published design, so calibrating a recovery changes that contract. Prefer
deleting the dead branch and its notices unless a recovery band is published and
`BUYER_DEFAULT_HAIRCUT_PCT` is recalibrated with it.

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

Re-verified: `marketing-contracts.ts:821-832` (due filter has no status check), `:822`
(evening gate), caller `market-system.ts:435` (source-verified).

Fix assessment: Valid as written; moving collection to Night changes posting order (and
therefore run-hash order), so it must land with a reference-baseline update. The
stage-5 claim that a delivered contract could be "later cancelled" was wrong:
`cancel_forward_contract` only accepts status `open` (`advanced-systems.ts:1357-1363`); the
real exposure is a contract already `defaulted` that still carries a receivable and is
collected in full at its payment day.

## New findings (enhancement pass)

### NEW-01 - A moisture-spec rejection makes the forward-contract invariant fail

- **Severity:** High (the advertised contract moisture spec cannot settle; the phase advance can be rejected)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/marketing-contracts.ts:1160-1167` (rejected lot is skipped and counted), `:1260-1271` (excused quantity), `:1419-1446` (status and delivered fields); `src/farmbench/engine/state/invariants.ts:1720-1733`; rejection point `src/farmbench/runner/dispatcher.ts:1518-1535`
- **Why it matters:** a lot wetter than the contract `maxMoisturePct` is skipped and its bushels are counted in `moistureRejectedQuantity`. `excusedQuantity` is then removed from the shortfall, but it is never counted in `deliveredQuantity`; with zero shortfall the code sets `deliveredQuantity = contract.quantity - excusedQuantity`. Every non-open contract must satisfy `deliveredQuantity + shortfallQuantity === contract.quantity`, and a settled one must have `deliveredQuantity === contract.quantity`, so any delivery with a moisture rejection (e.g. a 20%-moisture lot against `maxMoisturePct: 15`) produces `INVARIANT_VIOLATION` and the tool result or phase advance is rejected with no state change.
- **Fix:** make settlement and invariant agree on excused bushels: require `deliveredQuantity + shortfallQuantity + min(quantity, moistureRejectedQuantity ?? 0) === quantity`, and for `settled` require `deliveredQuantity + min(quantity, moistureRejectedQuantity ?? 0) === quantity`. (Folding the excused bushels into `deliveredQuantity` instead would also need the `grossDeliveredQuantity >= deliveredQuantity` check relaxed.) Keep `grossDeliveredQuantity` as physical intake.
- **Regression scenarios:**
  - Positive: sign a forward with `maxMoisturePct: 15`, deliver a 20%-moisture lot -> settlement succeeds, the contract is settled, and `assertStateInvariants` passes.
  - Negative: a lot above the elevator severe-moisture gate is still skipped without being excused (it keeps its shortfall), and a genuinely short dry delivery still becomes `defaulted` with a positive shortfall and a buyback penalty.

## Enhancement pass summary

Re-verified against current source on 2026-12-08; no dispatcher probe was run.

| ID | Disposition |
| --- | --- |
| F-72-1 | Confirmed (High) |
| F-72-2 | Confirmed (High) |
| F-72-3 | Confirmed (Medium) |
| F-72-4 | Confirmed (Medium) |
| F-72-5 | Confirmed (Low) |
| NEW-01 | New (High) |

Counts: 5 confirmed / 0 corrected / 0 invalidated / 1 new.
