# Stage 7 - Profit and repeatability

Verdict: **Technically supported**; **economic result not established**.

Goal: reconcile patronage, contract receipts, hedge P&L, margins, fees and liabilities in both NAV bases; repeat a contract/position cycle and test default, shortfall, expiry and insufficient-cash recovery through day 365.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Patronage | `patronageNight` once per year, `lastPatronageYearIndex` guard | source-verified |
| Contract receipts | forward/HTA collections posted at Night; deferred-pay receivables | source-verified |
| Hedge P&L | futures/options marks and settlement entries, margin calls | source-verified |
| Fees | exchange fees once per side; HTA/roll/cancel catalog fees | source-verified |
| Liabilities | margin-call shortfall -> accounts payable; co-op calls deferred/defaulted | source-verified |
| NAV | `scoreFarmRun` includes receivables, margin, co-op equity (haircut), obligations and positions in both bases | source-verified |
| Repeat cycle | contracts mature, positions reopen, next season starts from the canonical opening | source-verified structurally |
| Recovery | `INSUFFICIENT_FUNDS`/margin call paths are non-destructive; `depositFuturesMargin` cures | source-verified |
| Profit | requires a fixed-seed run; the committed reference records all three seeds unprofitable | committed-artifact |

## Gate Results

- Exposed/reachable/executed/effective/observable/settled: pass on the source trace.
- Repeatable: pass structurally.
- Economical: **not established**. Hedging changes variance; it is not a source of edge on its own.

No findings at this stage.
