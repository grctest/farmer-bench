# Findings and fixes

Ranked by severity. All `source-verified`; no runtime probe.

## F49-1 (Low) — The zero-profit margin is an evidence assertion, not a runtime guard

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/exploits.ts#MARGIN_RULE_MAX_PROFIT_CENTS` (`:41`), `#roundTripFlipBot` (`:44-58`), `#spreadScalpBot` (`:83-100`), `#buildExploitResult` (`:336-352`); `src/farmbench/engine/transaction-friction.ts#roundTripNetCents` (`:248-283`); `src/farmbench/engine/scoring.ts#terminalLiquidationBeatsHolding` (`:1797-1815`).
- **Why:** the zero-profit rule (max profit 0) is evaluated only over modelled probes in the validity suite; no live sale handler consults it. Live protection is the engine quote (no caller mark) plus the market's bid <= ask ordering. `roundTripNetCents` returns `sellNotional - buyNotional - fees - slippage` and its comment claims the result is "never a positive number", but it does not enforce `sellBidUnitCents <= buyAskUnitCents`, so an inverted spread yields positive profit. The terminal-gaming proof `terminalLiquidationBeatsHolding` likewise has no production caller.
- **Exact fix:** none required for correctness if the engine quote is the authority; if runtime enforcement is wanted, add a same-window round-trip check in the sale handler that refuses when realized profit exceeds `MARGIN_RULE_MAX_PROFIT_CENTS`. Otherwise correct the `roundTripNetCents` comment to state the bid <= ask precondition, and document that the margin rule is evidence-only.
- **Positive regression scenario:** `roundTripFlipBot` and `spreadScalpBot` report `marginHeld: true` on the default 500/495 probe with 50 bps fee and 20 bps slippage.
- **Negative regression scenario:** a probe with a deliberately inverted spread that yields positive profit reports `marginHeld: false` (rather than the helper claiming a guarantee it does not enforce).

## F49-2 (Low) — Futures margin and several receivable buckets settle at par in the forced basis

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` (`:1084-1110`: `margin: 1`, `receivables: 1`, `prepaid: 1`, `coop: 1`); `#terminalSettlementPayout` recovery buckets (`:1746-1767`).
- **Why:** a position closed into the forced basis keeps margin and cash-like receivables at full value while inventory, machinery and structures are haircut. This is documented as an auditable no-haircut decision and is not an uplift (par is the correct settlement value), but it means a flip through the futures margin account is not subject to the asset haircut. Recorded for completeness, not as a defect.
- **Exact fix:** none; keep the documented par basis. Optionally state in `lat.md/scoring.md#NAV and outcomes` that margin and receivables are cash-equivalent and intentionally excluded from the forced haircut.
- **Positive regression scenario:** a forced liquidation with a margin balance returns `navFor(state, 'forced').cents` including margin at par.
- **Negative regression scenario:** a holding-basis score is unchanged.

## Summary

Counts: Critical 0 · High 0 · Medium 0 · Low 2. All findings source-verified; none runtime-probed.
