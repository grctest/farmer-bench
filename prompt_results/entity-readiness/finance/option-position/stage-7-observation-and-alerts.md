# Stage 7 — Observation and alerts (option)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Status tool | `get_options` publishes open positions with strikes, expiries, marks and margin | Pass |
| Margin-call alert | `OPTION_MARGIN_CALL` notice from both the market-system and lifecycle posts, with position id and cents | Pass |
| Settlement notice | `OPTION_AUTO_SETTLED` names the position, reason and underlying close | Pass |
| Deadline wall | Option expiry dates are state-backed deadlines in `namedDeadlines` | Pass |
| Next enabling tool | `open_option` for a new position; `borrow_operating_line` on insufficient funds | Pass |

Trace: `src/farmbench/engine/financial-lifecycle.ts` notices; `src/farmbench/engine/observe-alerts.ts#namedDeadlines`. No finding.
