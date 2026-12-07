# Stage 4 - Decision reach

A terminal-derived signal can change a real marketing decision such as report-day sale timing,
and the agent can observe that the feed is active.

## Evidence matrix

| Gate | Result | Evidence (file:line) | Evidence class |
| --- | --- | --- | --- |
| Exposed - buy and read | Pass | `buy_sensor`, `get_sensors`, `get_advice` | source-verified |
| Reachable | Pass | phase `*`; price topic requires a known crop, info-advice.ts:451-471 | source-verified |
| Executed - signal staged | Pass | `makePendingAdviceRequest` for market topics, info-advice.ts:646-663 | source-verified |
| Effective - decision-usable signal | Pass | immediate read `decisionUsable: false`; delivered signal at `dueAt` via `signalRef`, info-advice.ts:302-343, :739-760 | source-verified |
| Effective - sale cap | Pass | `capBps` bounded by `ADVICE_SALE_PRICE_CAP_BPS`, info-advice.ts:333-336, :745 | source-verified |
| Effective - timing | Partial | terminal reduces noise but not lag; lag is driven by `advisedLagDays` (subscriptions), info-advice.ts:537-542 | source-verified |
| Observable - active feed | Pass | `get_sensors` lists the terminal; `get_advice` reports `marketSensorMultiplier`, info-advice.ts:772 | source-verified |
| Recoverable | Pass | `STALE_ADVICE`, `UNKNOWN_ID`, `UNKNOWN_CROP`, `INVALID_TOPIC`, `DUPLICATE_ADVICE_REQUEST`, `INSUFFICIENT_FUNDS`, `NO_OPERATOR` | source-verified |
| Economical | Not verified | no fixed-seed run | not probed |

## Trace

- Public tool/action: `get_advice` (info-advice.ts:238); `get_sensors` (info-economy.ts:412).
- Registration/availability: phase `*`, observe domain.
- Handler: info-advice.ts:273-801.
- Engine mutation: advice read, pending request, request key (info-advice.ts:613-724).
- Scheduler/Night caller: pending-advice delivery advances `dueAt` signals to decision-usable.
- Persisted state/invariants: `adviceReads`, `pendingAdviceRequests`, `weatherSignalRequests`.
- Observation/alert: `adviceAlerts`, `get_advice` output.
- Ledger/NAV: visit fee, info-advice.ts:626-645.
- Symbols: `makePendingAdviceRequest`, `adviceSaleDecision`, `marketSensorMultiplier`.
- Evidence class: source-verified; runtime not re-probed.

## Notes

The terminal improves the precision of the price observation that backs a sale-timing decision,
and the agent can observe both the installed feed and its multiplier in the output. It does not
change timeliness (lag) and does not itself execute a sale; the agent decides. The economic
value therefore depends on a run and is not asserted.
