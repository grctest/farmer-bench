# Gate 2 - Immediate and stateful

| Trace field | Evidence |
|---|---|
| Public tool/action | inspect/repair, outage report, automation service, sensor buy |
| Engine mutation | condition and last-inspected stamps; failed flag; outage days and automation pause; automation condition and year stamp; sensor install/drift. |
| Persisted state | all above |
| Observation | notices with ids |
| Recovery | repair/service/recalibrate |
| Buyer/disposal gate | condition-priced resale |
| Ledger/NAV | repair and maintenance cash; registered infrastructure NAV |
| Exact source symbol | `infrastructure-assets.ts#repairInfrastructureAsset`; `power-system.ts#reportGridOutage` |
| Evidence class | source-verified |

**Verdict: PASS.**
