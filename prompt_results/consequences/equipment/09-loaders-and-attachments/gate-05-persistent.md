# Gate 5 - Persistent

| Trace field | Evidence |
|---|---|
| Public tool/action | none; rollover |
| Persisted state | loader wear/hours/fuel, attachment stamps, infrastructure condition/failure, construct idempotency stamps |
| Year-boundary | `dayOrdinal`-based due days and storm stamps survive the boundary; no reset writer found |
| Clamps | `MAX_INFRASTRUCTURE_ASSETS` |
| Observation | due/failed notices |
| Recovery | inspect/repair |
| Buyer/disposal gate | condition persists |
| Ledger/NAV | registered infrastructure NAV |
| Exact source symbol | `infrastructure-service.ts#infrastructureDueDay` |
| Evidence class | source-verified |

**Verdict: PASS.**
