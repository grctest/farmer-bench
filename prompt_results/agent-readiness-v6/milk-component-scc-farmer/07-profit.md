# Stage 7 - Profit and repeatability

Fixed setup: seed 42, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days. Runtime not re-probed; economic result **not established**.

## Comparison paths (source-derived)

- **Premium:** low SCC, fat/protein at reference, cool tank -> `netMultiplier` above 1 at settlement, no dump.
- **High SCC:** the herd gate dumps at collect (SCC > 400) or the sale gate rejects (`SCC_DUMPED`), so the milk never becomes cash.
- **Warm tank:** `tankDumpShare` grades a partial dump and `milkAndBlock` blocks the sale above 4 C; a bound tank without calibration loses 40% cooler capacity, raising dump risk.
- **Withdrawn:** treatment ticks block collect and sale (`WITHDRAWAL_BLOCKED`), so treated milk is discarded rather than sold.
- **Missed milking:** `missedMilkingFactor` reduces daily milk, and parlor session/worker gates can defer the session.

Cash and inventory reconcile through the ledger: collect posts a ledger-neutral lot, sale posts the component-adjusted settlement once, and dumped milk is removed without a sale. Repeatability holds mechanically (tank ticks, diagnostics re-run after their interval, lots are minted with clock/sequence ids), but no second cycle was run and no profitability is claimed.

Because no 365-day fixed-seed run was executed, neither the premium strategy's profitability nor the losses of the failure strategies are measured; the source establishes the mechanics and the direction of the price effects only.
