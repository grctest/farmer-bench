# Stage 8 - Failure modes and recovery

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

| Failure | Behaviour | Specific? | Non-destructive? | Recoverable? |
| --- | --- | --- | --- | --- |
| Insufficient cash at open | `INSUFFICIENT_FUNDS`, `requiredCents`, `enablingTool: borrow_operating_line` | Yes | Yes: no posting before the check | Yes: borrow or shrink the position |
| Ineligible crop (flower) | named bushel-only code and reason from `bushelOnlyCropBlock` | Yes | Yes | Choose a bushel crop |
| Bad quantity/side/day | `INVALID_HEDGE` / `VALIDATION_ERROR` with the offending field | Yes | Yes | Retry with valid args |
| No quote | `INVALID_HEDGE` with reason | Yes | Yes | Retry later |
| Unknown position id | `UNKNOWN_POSITION` from close/deposit | Yes | Yes | Use a live id |
| Invalid deposit (non-integer, <=0, or above cash) | `INVALID_DEPOSIT` | Yes | Yes | Deposit a valid amount |
| Margin call | `MARGIN_CALL` notice, deadline, `deposit_futures_margin` | Yes | Yes | `deposit_futures_margin` cures when equity reaches the floor |
| Missed cure deadline | Forced liquidation through the balanced settlement helper | Yes (`MARGIN_LIQUIDATION`) | Yes: no exception, cash never negative; loss past margin becomes payables | Partial: position is gone; payable survives |
| Caller-forged price | Not accepted: no price argument is read on open/close; `IGNORED_SALE_PRICE_ARGS` documents ignored aliases | Yes | Yes | n/a |
| Duplicate settlement | Position removed in the same call that posts; expiry precedes mark/enforce at Night; fees once-keyed | Yes | Yes | n/a |
| Duplicate position id | Same-day open/close/open can reuse an id; `close_position` targets the first match and the open fee is once-keyed away | No | Not fully: identity is ambiguous, and a later duplicate `NOTICE-MARGIN-<id>` fails the notice-uniqueness invariant | Only by draining all same-id positions |

## Recovery notes

- `deposit_futures_margin` posts the deposit first, then checks whether equity reaches the
  standing-aware floor; if not, the deposit still increases margin but the call deadline
  remains. That is a correct conservative behaviour, but the stale deadline is not cleared by
  a market recovery (FUT-06).
- A liquidation writes an `accounts_payable` obligation when the loss exceeds margin; it is
  paid through the normal payable/obligation machinery, not by clawing back other cash.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Rejections are pre-posting and specific | `buy_futures`, `close_position`, `deposit_futures_margin`, `depositFuturesMargin` | source-verified |
| Liquidation is balanced and non-throwing | `#futuresSettlementEntries`, `#enforceFuturesMaintenance` | source-verified |
| Duplicate id path | count-based suffix in `buy_futures` | source-verified |
| Notice uniqueness invariant exists | `state/invariants.ts#assertUniqueIds` (notices) | source-verified |

## Verdict

Partially functional: individual rejections are specific and non-destructive, but the
duplicate-identity failure mode is not safely contained.
