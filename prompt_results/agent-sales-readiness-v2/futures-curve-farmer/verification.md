# Verification - futures-curve farmer

## Fixed evidence setup

- Seed 1 (`--seed 1`), current ruleset, standard opening scenario, horizon
  365 days. Runtime **not re-probed**: this batch is source-only, so no
  dispatcher probe, app run or live model provider was used.

## Verified in source

- `buy_futures` prices through `futuresQuoteCents`
  (`src/farmbench/tools/registry/markets.ts:1146-1156`), which applies the
  seasonal ratio and `FUTURES_CARRY_BPS_PER_DAY` 0.6 to expiry
  (`src/farmbench/engine/markets.ts:696-741`).
- `FuturesPosition` stores `expiryDay`/`expiryYearIndex`
  (`markets.ts:102-104`); `futuresMarkPriceCents` prices the stored expiry
  (`markets.ts:750-777`); expiry settlement at
  `src/farmbench/engine/market-system.ts:2000-2075`.
- `get_futures_curve` publishes the term structure
  (`src/farmbench/tools/registry/quotes.ts:147-200`).
- `roll_futures` closes the near leg at the mark and opens the deferred leg at
  the curve quote (`src/farmbench/tools/registry/advanced-systems.ts:1474-1645`).
- Position ids derive from array length (`markets.ts` registry `:1202`,
  `advanced-systems.ts:1596`).
- `CONTRACT_FEE_BANDS` (`src/farmbench/engine/calibrated-finance.ts:37-45`) is
  consumed by contract fee helpers, not futures; futures pay
  `EXCHANGE_FEE_BPS = 1` (`src/farmbench/engine/markets.ts:166-182`).
- `lat` knowledge-graph CLI/search was unavailable in this environment (no
  index/embedding key), so grounding is direct source reading plus the
  non-test `lat.md` docs listed in the prompt.

## Could not verify

- The realized curve/carry P&L at seed 1 over 365 days (needs the harness).
- Whether a duplicate-id sequence occurs in a scripted season (the code path is
  source-verified, not run).

## Commands / queries used

- `grep -rn "futuresQuoteCents|FUTURES_CARRY_BPS_PER_DAY|CONTRACT_FEE_BANDS|EXCHANGE_FEE" src`
- `grep -rn "roll_futures|get_futures_curve" src/farmbench/tools/registry`
- Direct reads of `markets.ts`, `market-system.ts`, `quotes.ts`,
  `advanced-systems.ts`, `calibrated-finance.ts`, `marketing-contracts.ts`.

## Evidence-class summary

- source-verified: all findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: none.
