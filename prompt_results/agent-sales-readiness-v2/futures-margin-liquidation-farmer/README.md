# Futures-margin-liquidation farmer - agent sales readiness audit

Lens: initial and maintenance margin, mark-to-market P&L and forced liquidation
must post balanced cash. Fixed evidence setup: seed 1 (`--seed 1`), current
ruleset, standard opening scenario, horizon 365 days. Runtime is **not
re-probed**; every claim is source-verified.

## Overall verdict

**Functional.**

- Technical result: the margin loop is real. `buy_futures` debits cash into
  the `margin` account at `FUTURES_INITIAL_MARGIN_RATE` (8%) plus an exchange
  fee (`src/farmbench/tools/registry/markets.ts:1113-1256`,
  `src/farmbench/engine/markets.ts:127`); the Night pass settles expired
  positions, persists marks from the stored expiry, and enforces maintenance
  with a cure window and forced liquidation
  (`src/farmbench/engine/market-system.ts:552-560`, `:1964-2075`, `:1356-1456`);
  every settlement uses the balanced `futuresSettlementEntries`
  (`src/farmbench/engine/market-system.ts:1197-1236`); margin is a NAV asset
  at par (`src/farmbench/engine/scoring.ts:159`, `:1099`).
- Economic result: the suspect seam ("liquidation leaves cash or margin
  unbalanced") is **not confirmed** - the posting helper balances by
  construction, with losses beyond margin becoming an `accounts_payable`
  obligation. Residual issues are calibration: the maintenance floor is keyed
  to the processor counterparty and can sit below the published 6% with a
  good score, and the interface comment still says 4%.

Counts: Critical 0, High 0, Medium 1, Low 3 (see
[findings-and-fixes.md](findings-and-fixes.md)).

## Files

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-position-shape.md](stage-2-position-shape.md)
- [stage-3-initial-margin.md](stage-3-initial-margin.md)
- [stage-4-mark-to-market.md](stage-4-mark-to-market.md)
- [stage-5-maintenance.md](stage-5-maintenance.md)
- [stage-6-cash-balance.md](stage-6-cash-balance.md)
- [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)
- [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
