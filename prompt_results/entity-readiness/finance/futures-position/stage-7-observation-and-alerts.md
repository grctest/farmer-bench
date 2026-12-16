# Stage 7 — Observation and alerts (futures)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Status tool | `get_futures_positions` publishes id, crop, side, quantity, entry, mark, margin and floor | Pass |
| Margin-call alert | `MARGIN_CALL` notice with position id, deadline and `enablingTool: deposit_futures_margin` | Pass |
| Liquidation alert | `Futures position … liquidated below maintenance margin` notice | Pass |
| Deadline wall | Cross-year expiry is present in `src/farmbench/engine/observe-alerts.ts#namedDeadlines` with absolute ordinals (prompt note FUT-02, resolved) | Pass |
| Next enabling tool | `deposit_futures_margin`; `borrow_operating_line` on insufficient funds | Pass |

Trace: `namedDeadlines`; `market-system.ts` margin notices. No finding.
