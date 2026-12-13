# Verification - futures-margin-liquidation farmer

## Fixed evidence setup

- Seed 1 (`--seed 1`), current ruleset, standard opening scenario, horizon
  365 days. Runtime **not re-probed**: this batch is source-only, so no
  dispatcher probe, app run or live model provider was used.

## Verified in source

- `FuturesPosition` fields (`src/farmbench/engine/markets.ts:97-125`);
  `FUTURES_INITIAL_MARGIN_RATE = 0.08` (`:127`),
  `FUTURES_MAINTENANCE_MARGIN_RATE = 0.06` (`:127-134`), stale comment at
  `:96-101`.
- `buy_futures` (`src/farmbench/tools/registry/markets.ts:1113-1256`) debits
  margin and cash, posts the exchange fee, and appends the position;
  `close_position` (`:1269-1354`) settles at the engine mark;
  `deposit_futures_margin` (`:1356-1385`) cures calls.
- Night chain: `settleExpiredFutures` -> `markFuturesToMarket` ->
  `enforceFuturesMaintenance` (`src/farmbench/engine/market-system.ts:552-560`);
  settlement helper (`:1197-1236`); floor (`:1227-1248`); call/cure
  (`:1249-1354`); liquidation (`:1401-1456`).
- Margin is a NAV asset at par (`src/farmbench/engine/scoring.ts:159`,
  `:1099`).
- The finance system is not the margin authority: the market system posts the
  margin/P&L entries directly to the ledger and refreshes
  `finance.cashCents`; NAV reads the ledger-derived balances
  (`src/farmbench/engine/finance-system.ts:142-185`).
- `lat` knowledge-graph CLI/search was unavailable in this environment (no
  index/embedding key), so grounding is direct source reading plus the
  non-test `lat.md` docs listed in the prompt.

## Could not verify

- The realized cash/NAV path at seed 1 over 365 days (needs the harness).
- Whether a call is practically reachable in a season (needs a run); the
  threshold arithmetic is source-verified only.

## Commands / queries used

- `grep -rn "FUTURES_INITIAL_MARGIN_RATE|FUTURES_MAINTENANCE|futuresSettlementEntries|enforceFuturesMaintenance|markFuturesToMarket" src`
- `grep -rn "buy_futures|close_position|deposit_futures_margin" src/farmbench/tools/registry`
- Direct reads of `markets.ts`, `market-system.ts`, `scoring.ts`,
  `finance-system.ts`, `reputation.ts`.

## Evidence-class summary

- source-verified: all findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: none.
