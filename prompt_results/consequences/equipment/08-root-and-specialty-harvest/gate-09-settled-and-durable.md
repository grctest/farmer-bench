# Gate 9 - Settled and durable

| Trace field | Evidence |
|---|---|
| Public tool/action | harvest, cool, cull, sale |
| Engine | `ledger.ts#postLedgerEntry`; deterministic lot ids (`L-{fieldId}-{zoneId}-{cropId}-Y{year}[-cutN]`); `assertFlowerCutRolloverReplay` pins day-365/730 cut-cycle replay so a repeated harvest cannot reset cuts or settlement keys twice. |
| Persisted state | ledger/cash reconciled |
| Observation | cash from journal |
| Recovery | deterministic ids |
| Buyer/disposal gate | lien guard |
| Ledger/NAV | `computeNav` same state |
| Exact source symbol | `crop-zones.ts#assertFlowerCutRolloverReplay` |
| Evidence class | source-verified |

**Verdict: PASS.**
