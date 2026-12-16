# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Medium) — Short-option margin calls overdraw cash with no liquidation backstop

- **Where:** `src/farmbench/engine/market-system.ts#postOptionMarginCalls`
  (posts `margin` debit / `cash` credit for the full `dueCents` without checking
  `finance.cashCents`); `src/farmbench/engine/options.ts#optionMarginCallCents`.
- **Observed:** a short option whose maintenance requirement rises posts the
  entire shortfall, driving cash negative if the farm cannot pay. Unlike
  futures (`#enforceFuturesMaintenance` → forced liquidation after 3 days), a
  short option has no forced-close path: `settle_option` refuses a short before
  expiry. The farm can therefore sit with negative cash and an open short until
  expiry, or go bankrupt through the ordinary finance gate.
- **Fix:** before posting, compare with available cash; if short, either
  liquidate the short at the engine mark (new `forceSettleOption` branch) or book
  the unpaid part as `accounts_payable` (mirroring
  `futuresSettlementEntries`) and surface an enabling tool. Add a unit test for
  a cash-poor short.

## F2 (Low) — Two-argument premium helper still returns the flat catalog rate

- **Where:** `src/farmbench/engine/options.ts#optionPremiumCentsPerUnit` (the
  `underlyingPriceCents === undefined || daysRemaining === undefined` branch).
- **Observed:** the named suspect "flat catalog premium" is only true for this
  fallback; the live `open_option` path passes both arguments. A caller using
  the short form receives a number that looks like a quote but ignores
  intrinsic value.
- **Fix:** rename or tag the fallback (`catalogPremiumOnly: true`), or require
  the engine close and days for any quote-shaped call.

## F3 (Low) — No committed option-settlement artifact

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** cash postings are source-verified but no `--seed 1` probe records
  a short margin call or an exercised long.
- **Fix:** add a deterministic unit/integration fixture that opens a short,
  forces a call, and settles at expiry; optionally a paired lens.

## Non-findings (checked, no defect)

- Live premium is intrinsic + sqrt-of-time, floored by the catalog rate and
  standing-adjusted.
- Time value decays to zero at expiry and is signed by side.
- Nightly marks persist mark value, P&L and floor from the engine close.
- Open/settle routes mutate state and post balanced cash; fees are once-keyed.
- Caller underlying price, exercise flag and volatility are ignored.
