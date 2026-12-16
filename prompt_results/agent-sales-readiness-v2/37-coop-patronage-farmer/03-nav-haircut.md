# Stage 3 — NAV haircut

Question: does `coopEquityValueCents` apply the published haircut to the equity half in scoring?

## What works

- **source-verified** `coopEquityValueCents(equity, haircutPct = COOP_EQUITY_HAIRCUT_PCT)` returns
  `max(0, round(equity * (1 - haircut)))` with `COOP_EQUITY_HAIRCUT_PCT = 0.15`
  (`src/farmbench/engine/coop.ts:13`, `:129-140`).
- **source-verified** Scoring uses it for the `coop` NAV bucket: `defaultPricers.coopEquity` calls
  `coopEquityValueCents(state.extendedSystems?.coop?.equityCents ?? 0)` (`scoring.ts:303-306`), and
  `collectRawSums` reads `pricers.coopEquity` (`scoring.ts:800`).
- **source-verified** `coopEquityFromState` is the single authority exposing equity, value, haircut and shares (`coop.ts:143-159`), used by the read tools.

## What is broken

- **source-verified** `FORCED_LIQUIDATION_HAIRCUTS.coop` is 1 ("settle at par", `scoring.ts:1052-1080`),
  so the forced-liquidation basis applies no additional discount to an illiquid equity stake. The
  holding basis already applies the 15% haircut inside the raw sum, so both bases value the same
  stake identically; liquidation never marks it worse than holding.
- **source-verified** A co-op failure writes equity to 0, so the haircut is moot only after failure.

Fix: decide whether liquidation should haircut co-op equity further (or apply a redemption discount),
and document that the 15% is a valuation haircut, not a liquidation one.
