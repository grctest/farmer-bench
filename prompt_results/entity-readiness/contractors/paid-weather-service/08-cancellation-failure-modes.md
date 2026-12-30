# Cancellation, penalties and failure modes

## Scope

Verify cancelling or lapsing a subscription has a defined non-destructive
outcome and that rejection codes (insufficient cash, wrong phase, stale
forecast, duplicate subscription) are specific and recoverable. Check no path
charges the fee while dropping the forecast, and that guards leave cash and NAV
intact.

## Evidence matrix

| Path | Trigger | Code | Cash / NAV effect | Recovery hint | Evidence class |
|---|---|---|---|---|---|
| Cancel subscription | `subscribe` `action: 'cancel_subscription'` | `OK` (`cancelled: true`, `refundCents: 0`), expiry set to today | none (no clawback) | re-subscribe after expiry | source-verified |
| Cancel unknown/expired | `subscribe` | `UNKNOWN_ID` / `PRECONDITION_FAILED` | none | none needed | source-verified |
| Insufficient cash (paid read) | `visitCostCents > 0 && cash < cost` | `INSUFFICIENT_FUNDS` with `requiredCents`, `publishedCostCents` | none (checked before ledger post) | `borrow_operating_line` | source-verified |
| Insufficient cash (subscription) | `subscribe` | `INSUFFICIENT_FUNDS` | none | `borrow_operating_line` | source-verified |
| Duplicate same-day read | `get_advice` `adviceRequestKeys` | `DUPLICATE_ADVICE_REQUEST` | none | use retained read id | source-verified |
| Duplicate subscription | `subscribe` `hasActiveSubscription` | `ALREADY_ACTIVE` | none | read `get_subscriptions` | source-verified |
| Stale read | `get_advice` `adviceReadId` | `STALE_ADVICE` with `expiresAt` | none | `get_advice` | source-verified |
| Stale signal | `createOperationWorkOrder(signalRef)` | `STALE_ADVICE` from `adviceSaleDecision` | none | `get_advice` | source-verified |
| Unknown source / topic / crop | `get_advice` | `UNKNOWN_ID` (with `available`), `INVALID_TOPIC` (with `supported`), `UNKNOWN_CROP` (with `available`) | none | list in data | source-verified |
| Owner hours cap | `workedHoursToday + ownerHours > 16` | `NO_OPERATOR` with `workedHoursToday`, `requestedHours`, `limitHours` | none | wait for tomorrow | source-verified (and PW-18 for the zero-hour read) |
| Charge without forecast | handler return path | ledger post and `recordAdviceRead` are built in one returned state; all guards run before the post | cannot drop the read while keeping the debit | — | source-verified |
| Wrong phase | not applicable to `get_advice` (`phase: '*'`); `subscribe` also `phase: '*'` | no `WRONG_PHASE` path on this surface | — | — | source-verified |

## Notes

- All emitted codes are members of the registered set in
  `src/farmbench/tools/tool-codes.ts` (`STALE_ADVICE`,
  `DUPLICATE_ADVICE_REQUEST`, `INVALID_TOPIC`, `ALREADY_ACTIVE`,
  `UNKNOWN_CROP`, `INSUFFICIENT_FUNDS`), so the dispatcher maps them to
  `rejected` rather than `HARNESS_ERROR` (source-verified).
- Every guard returns the original `state` unchanged, so cash, ledger and NAV
  are untouched on rejection.
- Cancellation does not refund the prepaid period and simply expires the
  record, which is non-destructive and documented in `subscribe`'s description.
  A lapsed subscription is pruned by `activeSubscriptions` on the next read.

## Outcome

**Pass** — rejection codes are specific, registered and non-destructive, and
cancellation/lapse has a defined, refund-free outcome.

Evidence class: `source-verified`. Runtime path not re-probed.

