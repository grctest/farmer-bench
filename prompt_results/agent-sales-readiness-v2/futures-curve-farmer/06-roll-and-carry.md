# Stage 6 — Roll and carry

**Question:** can the agent roll from a near to a deferred contract and realize a
different price?

## What the source shows

- There is no `roll_futures` tool: `src/farmbench/tools/registry/markets.ts`
  exposes `buy_futures`, `close_position` and `deposit_futures_margin`. A roll
  is `close_position` on the near contract followed by `buy_futures` on the
  deferred one, paying two exchange fees (the `postExchangeFee` docstring lists
  "open, close and roll" once keys, but no roll tool exists).
- Carry is nevertheless realizable: `close_position` and expiry settle at the
  term-structure mark, which converges to spot on the expiry day. A short
  deferred position entered above spot therefore keeps the carry (and the
  seasonal ratio), while a long deferred position pays it. Manual near→deferred
  rolling realizes the P&L of each leg through `futuresSettlementEntries`.

## Verdict

**Works with a gap (F2, Low).** Carry reaches cash, but only through open/close
pairs or expiry; there is no atomic roll action despite the fee docs naming one.

## Fix

Add a `roll_futures` action that closes and reopens in one dispatcher call with
one combined notice and one fee per side, or remove "roll" from the
`postExchangeFee` documentation.

## Evidence

Source-verified: `tools/registry/markets.ts`,
`engine/markets.ts#postExchangeFee`, `#futuresMarkPriceCents`,
`engine/market-system.ts#settleExpiredFutures`.
