# Gate — Observable and recoverable

Evidence class: **source-verified**. No runtime probe.

## Result

**Pass with local gaps.**

| Check | Result | Evidence |
|---|---|---|
| Observations disclose state | pass | `info.adviceSources`, `info.adviceReads`, `info.pendingAdvice` with lag, cost, expiry, confidence, question fit |
| Deadlines and opportunities | pass | `adviceAlerts` + `observe-alerts.ts` stale-read and stale-signal alerts naming `get_advice` |
| Next enabling tool | pass | `info.enablingTool: 'get_advice'`; stale-read rejection carries `enablingTool: 'get_advice'` |
| Specific rejection codes | pass | `UNKNOWN_ID`, `INVALID_TOPIC`, `UNKNOWN_CROP`, `DUPLICATE_ADVICE_REQUEST`, `STALE_ADVICE`, `NO_OPERATOR`, `VALIDATION_ERROR` — all registered in `tool-codes.ts` |
| Non-destructive rejections | pass | failed envelopes carry `cashBeforeCents`/`cashAfterCents` and `stateHashBefore` when unchanged |
| Retry/recovery | partial | `UNKNOWN_ID` lists available ids; `STALE_ADVICE` names `get_advice`; pre-delivery `signalRef` gives bare `UNKNOWN_ID` (`NC-11`); owner-hour exhaustion is not recoverable (`NC-04`) |

See [06-observation-and-persistence.md](06-observation-and-persistence.md) and
[07-failure-modes-and-recovery.md](07-failure-modes-and-recovery.md).

