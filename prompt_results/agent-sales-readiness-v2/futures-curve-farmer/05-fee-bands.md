# 05 — Fee bands

**Question:** does `CONTRACT_FEE_BANDS` apply real, expiry-aware fees that reach
cash?

**Verdict:** **Missing for futures.** `CONTRACT_FEE_BANDS` is a real published
table that reaches cash through the *forward-family* contract rail, but no
futures path consults it and it has no expiry dimension. Futures pay a flat
`EXCHANGE_FEE_BPS` (1 bp, min 1c) per side, which does reach cash.

## Design intent

- `lat.md/marketing-channels.md` (`Forward contracts and collections`):
  "Calibrated Plan 29 fee bands for HTA locks/rolls/shortfalls, basis,
  minimum-price premium/service and deferred-pay storage live in
  `CONTRACT_FEE_BANDS` ... exchange-traded brokerage stays out of scope."
- `lat.md/events-markets.md#Contracts and futures`: every traded futures or option
  side pays `EXCHANGE_FEE_BPS` basis points of notional through
  `postExchangeFee`, posted once per side against marketing and cash with a
  stable `onceKey` on futures open, close and roll.

## Source trace

- `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS` has exactly
  seven forward-family bands (`htaLock`, `htaRoll`, `htaShortfallCancellation`,
  `basisLock`, `minimumPricePremium`, `minimumPriceService`,
  `deferredPayStorage`). None has an expiry/days-to-delivery key.
- Its accessors (`htaLockFeeCentsPerBu`, `htaRollFeeCentsPerBu`,
  `htaShortfallCancellationFeeCentsPerBu`, `basisLockFeeCentsPerBu`,
  `minimumPricePremiumCentsPerBu`, `minimumPriceServiceFeeCentsPerBu`,
  `deferredPayStorageFeeCents`) are called only from
  `src/farmbench/engine/marketing-contracts.ts` (signing/rolling/cancelling HTA,
  basis, min-price and deferred-pay contracts) and `market-advice.ts`.
- Futures paths (`buy_futures`, `close_position`, `roll_futures`) call
  `exchangeFeeCents` / `postExchangeFee` from `src/farmbench/engine/markets.ts`,
  which use `EXCHANGE_FEE_BPS = 1` and `EXCHANGE_FEE_MIN_CENTS = 1`. No path
  reads `CONTRACT_FEE_BANDS`.

## Runtime evidence (seed 1)

From `probes/probe-futures-curve.seed1.ts`:

- `BUY_NEAR_FORGED_PRICE` — 5,000 bu at 470c: `cashDeltaCents: -188,235`
  = 188,000 margin + **235** exchange fee (`470 × 5000 × 1 bp`).
- `SAME_INSTANT_ROUND_TRIP` — close at 458c: `feeCents: 229`
  (`458 × 5000 × 1 bp`).
- `ROLL_NEAR_TO_DEFERRED` — roll fee `feeCents: 229`, charged once.
- The fee lands in cash via the ledger posting
  `marketing debit / cash credit` with a stable `onceKey`
  (`futures-exchange-fee:<id>:open|close|roll`), so it is real money and
  replay-safe.

## Verdict detail

- **Real fees reach cash:** yes, the exchange fee does, on open, close, roll and
  option legs.
- **Expiry-aware fees:** no. The fee is flat per side on notional; nothing in the
  futures rail reads `expiryDay`, `expiryYearIndex` or `daysToExpiry` to vary a
  fee.
- **`CONTRACT_FEE_BANDS` reaching futures cash:** no. The docs explicitly exclude
  exchange-traded brokerage, so this is a documented design boundary rather than
  a silent dead seam — but it does not meet the audit prompt's expectation of an
  expiry-aware fee band on futures.

## Fixes

- Option A (document the boundary): state in `lat.md/marketing-channels.md` and
  `lat.md/events-markets.md` that futures pay only the flat `EXCHANGE_FEE_BPS`
  and that `CONTRACT_FEE_BANDS` is out of scope for exchange-traded futures;
  link `FUTURES_EXCHANGE_FEE` provenance in calibration.
- Option B (implement expiry-aware futures fees): add a `futuresExpiry` band
  family to `CONTRACT_FEE_BANDS` keyed by days-to-expiry (e.g. near/deferred),
  thread `deliveryDay` into `exchangeFeeCents` (or a new
  `futuresExchangeFeeCents(notionalCents, daysToExpiry)`), and use it in
  `buy_futures`, `close_position` and `roll_futures`. Keep `onceKey` idempotency.
- Regression test: a deferred contract pays a strictly different fee than a near
  contract, and both post to cash/marketing in a balanced ledger.

