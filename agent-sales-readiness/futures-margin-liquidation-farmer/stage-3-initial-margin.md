# Stage 3 — Initial margin

The agent needs `buy_futures` to debit real cash at the documented 8% rate, reject unfunded or malformed opens, and expose the debit in both the ledger and the observation. This is the strongest part of the loop: the rate is a constant, the quote is engine-derived, the deposit is a balanced `margin`/`cash` posting, and `finance.cashCents` is resynced from the ledger — though the resulting margin balance is not surfaced to the agent.

## What works

- `FUTURES_INITIAL_MARGIN_RATE = 0.08` (`src/farmbench/engine/markets.ts:46`) is applied at `src/farmbench/tools/registry/markets.ts:1215-1219`: `notional = round(qty × entryPrice)`, `marginCents = max(1, round(notional × rate))`. [[lat.md/events-markets#Contracts and futures]]
- The entry price is `marketPrice(market, marketCrop)` at `registry/markets.ts:1194` — the engine quote, not a caller price (Stage 7). A missing quote returns `INVALID_HEDGE` (`:1195-1201`); non-positive or non-finite quantity is rejected (`:1204-1211`); bad `side` is rejected (`:1212-1218`); unfunded opens return `INSUFFICIENT_FUNDS` with the required cents (`:1220-1224`); `deliveryDay` must be an integer in 1…365 (`:1226-1236`).
- The deposit is a real double-entry posting: `debit margin / credit cash` at `registry/markets.ts:1253-1270`, followed by `finance.cashCents = accountBalanceCents(ledger,'cash')` at `:1276`. The `margin` asset account exists in `CHART_OF_ACCOUNTS` (`src/farmbench/engine/ledger.ts:57`), and `postLedgerEntry` enforces positive safe-integer amounts and balanced totals (`ledger.ts:127,373-391`). [[lat.md/finance#Ledger]]
- The result data echoes the full position plus `notionalCents` (`:1284`), giving the caller the id needed for a later `close_position`.

## What is broken or missing for an AI agent

- **Margin balance is invisible.** Nothing in `buildObservation` exposes the `margin` account balance or the position's margin deposit; the agent can infer the debit only by comparing `cashCents` across rounds. [[lat.md/tools#Observations]]
- **No receipt beyond the call result.** If the `buy_futures` result is not retained (e.g., across a sleep or a compacted context), the agent has no way to recover the position id, because no read tool lists positions (Stage 1).
- **`deliveryDay` is validated but unused.** The argument is accepted and stored as `expiryDay` (`registry/markets.ts:1243-1247`) but never triggers settlement (Stage 2), so the "delivery" half of the margin contract is cosmetic.

## How to fix

- Add `marginBalanceCents` and the new `futures.positions[]` to the observation and populate from the ledger `margin` account and `state.market.positions`.
- Return an `enablingTool: 'get_futures_positions'` hint with `buy_futures` result data, and persist the position id in observation so it survives context compaction.
- Enforce expiry on the nightly path (Stage 2 fix) so `deliveryDay` has a real effect.

## Evidence

Source-verified: `markets.ts:46`; `registry/markets.ts:1194-1284` (validation branch, ledger posting, cash resync, result data); `ledger.ts:57,127,373-391`; `observe.ts:667`. No runtime probe (EIO), see folder README.
