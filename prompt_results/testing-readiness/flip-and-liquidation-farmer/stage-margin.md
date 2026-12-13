# Stage: margin rule

Design intent: `lat.md/design-decisions.md#Gameability resistance` says a one-run or same-window win must not be publishable and the zero-profit margin removes free gain. The prompt asks that the margin rule removes the free gain from a same-window flip.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | exploit probes run in the validity suite (`src/farmbench/validity/exploits.ts:41-120`). |
| Reachable | Yes | validity evidence V6 consumes the probe results. |
| Executed | Yes | `roundTripFlipBot` and `spreadScalpBot` compute profit and `marginHeld` (`:44-100`). |
| Effective | Evidence-only | no live sale handler consults `MARGIN_RULE_MAX_PROFIT_CENTS` (0) (`:41`, `:55`, `:77`, `:99`). |
| Observable/recoverable | Yes | `ExploitResult.marginHeld` is persisted in validity evidence. |
| Settled/durable | N/A | probe-only. |
| Repeatable/economical | Yes | deterministic given the probe. |

## Per-stage trace

- **Probe:** buy at ask, sell at bid, subtract both-way fees and slippage (`src/farmbench/engine/transaction-friction.ts:248-283`).
- **Margin threshold:** `MARGIN_RULE_MAX_PROFIT_CENTS = 0`; `marginHeld = profit <= 0` (`exploits.ts:41-100`).
- **Result builder:** applies the same rule with risk-carrying margin (`:336-352`).
- **Live protection:** engine quotes (no caller price) plus the market's bid <= ask ordering, not a runtime margin guard.
- **Gap:** `roundTripNetCents` returns `sellNotional - buyNotional - fees - slippage`; its comment claims the result is "never a positive number", but nothing rejects `sellBidUnitCents > buyAskUnitCents`, so an inverted spread yields positive profit and the comment overstates the guarantee.
- **Ledger/NAV:** none in the probe.
- **Source symbol:** `src/farmbench/validity/exploits.ts#MARGIN_RULE_MAX_PROFIT_CENTS`, `src/farmbench/engine/transaction-friction.ts#roundTripNetCents`.
- **Evidence class:** source-verified.

## Notes

The zero-profit margin is an evidence assertion, not a runtime guard (F49-1). A genuine intra-window market move could still produce realized profit that the probe does not observe.
