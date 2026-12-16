# Stage 4 — Payment (co-op capital call)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Requires an outstanding call | `coop_capital_call` returns `NO_OUTSTANDING_CALL` with `schedule_coop_capital_call` (prompt COOP-01 resolved) | Pass |
| Cash expense posts once | Cash credit, `coop_equity` debit, `coop.equityCents` increased; scheduled item removed | Pass |
| Duplicate payment posts nothing | The call item is gone after settlement; a second call returns `NO_OUTSTANDING_CALL` | Pass |
| Insufficient cash | `INSUFFICIENT_FUNDS` with required/shortfall and `borrow_operating_line` | Pass |
| Ledger/equity parity | Both the ledger asset and `coop.equityCents` move by the same cents | Pass |

Trace: `src/farmbench/tools/registry/finance.ts#coop_capital_call`; `settleDueCoopCapitalCalls`. No finding at this stage.
