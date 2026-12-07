# Stage 5 - Short-option margin call and settlement

Does `optionMarginCallCents` raise a real cash debit for a short position, with `settleOptionPosition` closing it?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Call helper computes a shortfall | `optionMarginCallCents` `src/farmbench/engine/options.ts:501-520` | source-verified | Pass |
| Night pass posts a real cash debit | `postOptionMarginCalls` `src/farmbench/engine/market-system.ts:1888-1947` | source-verified | Pass |
| Call is recorded in position margin | `market-system.ts:1919-1928` | source-verified | Pass |
| Settlement closes the position | `settleOptionPosition` `options.ts:392-444`; `financial-lifecycle.ts:77-142`; tool `advanced-systems.ts:880-1035` | source-verified | Pass |
| Margin is released on settlement | `optionSettlementCashFlowCents` `options.ts:473-498` | source-verified | Pass |
| Margin requirement uses the option's mark/liability | `options.ts:515-519` | source-verified | **Fail** |
| Cash sufficiency is checked before a call | `market-system.ts:1903-1911`; `financial-lifecycle.ts:175-183` | source-verified | **Fail** |
| A forced liquidation exists for short options | `financial-lifecycle.ts:77-208` (settle only at expiry) | source-verified | **Fail** |
| Settlement loss beyond margin books a payable | `advanced-systems.ts:949-986`; `financial-lifecycle.ts:94-111` | source-verified | **Fail** (unlike futures) |

## Trace

- Required margin = `underlyingPrice * quantity * maintenancePct / 100 - postedMargin` (`options.ts:515-519`).
- Two Night passes call it: `postOptionMarginCalls` (20%) and `financial-lifecycle` (`max(20%, 6%)`). The finance pass runs after the market pass (`src/farmbench/engine/systems.ts:207-229`), so the second shortfall is normally zero.
- Cash posting: debit `margin`, credit `cash`; no cash check, no refusal code.
- Settlement: `cashCents` for a short exercise is `intrinsic + premiumTotal` (intrinsic negative), posted as `marketing` debit / `cash` credit, plus margin release.

## What works

A short position that breaches the requirement is charged real cash into margin, the charge is recorded so it is not repeated, and settlement closes the position and releases margin.

## What is broken

1. **Put margin is inverted.** As the underlying falls, the required margin falls toward zero, while a short put's liability rises toward the strike. A deep-ITM short put can carry almost no margin while facing a strike-sized settlement loss.
2. **No liquidation and no payable fallback.** Unlike futures (`futuresSettlementEntries` books `accounts_payable`), option settlement can drive cash negative with no remedy or terminal accounting.
3. **Unchecked cash debit.** A call can overdraw cash and seed bankruptcy instead of being refused or capped.
4. **Ordering-dependent de-duplication.** Two passes post the same conceptual call; only the market-before-finance order prevents a double charge.

## How to fix

Require `max(underlying, strike) * qty * pct` (or `markValue` plus a buffer) for shorts, add a liquidation/cure deadline, refuse or payable-book a call that exceeds available cash, and keep a single Night authority for option margin.
