# Gate 7 - Recoverable at real cost

| Trace field | Evidence |
|---|---|
| Public tool/action | `repair_machine`, `repair_infrastructure_asset`, `repair_structure`, `inspect_infrastructure_asset`, `refuel`, `configure_machine` |
| Engine | `machinery.ts#applyIdempotentRepair`; `infrastructure-assets.ts#repairInfrastructureAsset` |
| Recovery gain | bounded condition gain; defect flags clear only at the engine's threshold |
| Persistence | repair history |
| Observation | receipts |
| Buyer/disposal gate | post-repair quote |
| Ledger/NAV | repair once |
| Exact source symbol | `machinery.ts#applyIdempotentRepair` |
| Evidence class | source-verified |

**Verdict: PASS.**
