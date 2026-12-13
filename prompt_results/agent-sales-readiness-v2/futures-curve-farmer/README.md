# Futures-curve farmer - agent sales readiness audit

Lens: every futures entry uses spot regardless of expiry, so a term structure
or carry trade is impossible. Fixed evidence setup: seed 1 (`--seed 1`),
current ruleset, standard opening scenario, horizon 365 days. Runtime is **not
re-probed**; every claim is source-verified.

## Overall verdict

**Functional.**

- Technical result: the named suspect seam is stale. `buy_futures` prices
  entries through `futuresQuoteCents`, which applies the delivery day's own
  seasonal factor and a linear carry per day to expiry
  (`src/farmbench/tools/registry/markets.ts:1146-1156`,
  `src/farmbench/engine/markets.ts:696-741`,
  `FUTURES_CARRY_BPS_PER_DAY = 0.6` at `:137`). `FuturesPosition` stores
  `expiryDay`/`expiryYearIndex` (`markets.ts:102-104`), the Night mark prices
  the stored expiry (`markets.ts:750-777`,
  `src/farmbench/engine/market-system.ts:1964-1996`), `get_futures_curve`
  publishes a term structure (`src/farmbench/tools/registry/quotes.ts:147-200`),
  and `roll_futures` closes the near leg at its mark and opens the deferred
  leg at the curve quote, reporting the captured spread
  (`src/farmbench/tools/registry/advanced-systems.ts:1474-1645`).
- Economic result: curve and carry value are real and settle through balanced
  postings. Residual defects: futures position ids can duplicate after a
  close, and the curve rows do not name the contract year they price.

Counts: Critical 0, High 0, Medium 1, Low 2 (see
[findings-and-fixes.md](findings-and-fixes.md)).

## Files

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-entry-price.md](stage-2-entry-price.md)
- [stage-3-position-fields.md](stage-3-position-fields.md)
- [stage-4-deferred-quote.md](stage-4-deferred-quote.md)
- [stage-5-fee-bands.md](stage-5-fee-bands.md)
- [stage-6-roll-carry.md](stage-6-roll-carry.md)
- [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)
- [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
