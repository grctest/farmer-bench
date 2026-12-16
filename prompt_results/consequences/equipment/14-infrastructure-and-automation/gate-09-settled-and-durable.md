# Gate 9 - Settled and durable

| Trace field | Evidence |
|---|---|
| Public tool/action | repair, maintenance, energy settlement |
| Engine | `ledger.ts#postLedgerEntry`; once keys (`energy-settlement:`, `biogas-settlement:`, `power-export-settlement:`, repair keys); automation annual fee year stamp. |
| Persisted state | ledger/cash reconciled |
| Observation | cash from journal |
| Recovery | once keys |
| Buyer/disposal gate | lien guard |
| Ledger/NAV | `computeNav` same state |
| Exact source symbol | `automation-assets.ts#chargeAutomationAnnualMaintenance` |
| Evidence class | source-verified |

**Verdict: PASS.**
