# Stage 3 - Initial margin

Does `FUTURES_INITIAL_MARGIN_RATE` actually debit cash when a position opens via `buy_futures`?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Initial rate is 8% | `FUTURES_INITIAL_MARGIN_RATE` `src/farmbench/engine/markets.ts:124-126` | source-verified | Pass |
| Margin is 8% of engine notional | `src/farmbench/tools/registry/markets.ts:1111-1115` | source-verified | Pass |
| Cash sufficiency is checked | `src/farmbench/tools/registry/markets.ts:1116-1122` | source-verified | Pass |
| Cash is debited, margin credited | `postLedgerEntry` `src/farmbench/tools/registry/markets.ts:1149-1165` | source-verified | Pass |
| Entry price is engine-derived | `futuresQuoteCents` `src/farmbench/tools/registry/markets.ts:1083-1090` | source-verified | Pass |

## Trace

- Public tool: `buy_futures` (`domain: markets`, phase `M/A/E`), schema admits `crop`, `qty`/`quantityBu`, `side`, `deliveryDay`.
- Handler: `src/farmbench/tools/registry/markets.ts:1047-1188`.
- Engine mutation: appends a `FuturesPosition` to `MarketState.positions` (`:1174-1177`).
- Persisted state: `marginCents` on the position and the `margin` ledger asset.
- Ledger: debit `margin`, credit `cash` for the margin (balanced pair).
- Observation: `get_futures_positions` reports `initialMarginCents`.
- NAV: cash falls, margin asset rises, NAV unchanged.

## What works

The debit is real, cash-gated and balanced. The rate is a live authority, not a doc-only constant.

## What is broken

No exchange commission, clearing fee or margin interest is charged. `CONTRACT_FEE_BANDS` explicitly excludes exchange-traded futures and options (`src/farmbench/engine/calibrated-finance.ts:31-45`). The margin constants are also not registered in `PROVISIONAL_REGISTER` or `SOURCE_REGISTER`, so their provisional status is not machine-tracked.

## How to fix

Add a futures fee band and register the 8%/6% margin rates (and carry/convergence) as provisional constants bound to calibration bands. Keep the balanced margin pair unchanged.
