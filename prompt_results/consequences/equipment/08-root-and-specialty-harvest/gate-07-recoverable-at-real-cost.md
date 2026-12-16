# Gate 7 - Recoverable at real cost

| Trace field | Evidence |
|---|---|
| Public tool/action | re-cut, re-lift, cure, cool, `hold_flowers`, sort/cull, `repair_machine`, `hire_contractor` |
| Engine | `crop-quality.ts#potatoCureOutcome`, `#protectClampLot`; `infrastructure-assets.ts#buildFlowerCoolerStructure`; `machinery.ts#machineRepairQuote`; `shop.ts#quoteCustomHireReplacement`. |
| Recovery gain | bounded; reclaimed root storage or cooler setpoint changes decay, never restores lost grade for free. |
| Persistence | cull history remains. |
| Observation | status after action. |
| Buyer/disposal gate | post-recovery grade. |
| Ledger/NAV | paid once. |
| Exact source symbol | `crop-quality.ts#protectClampLot`; `infrastructure-assets.ts#buildFlowerCoolerStructure` |
| Evidence class | source-verified |

**Verdict: PASS.**
