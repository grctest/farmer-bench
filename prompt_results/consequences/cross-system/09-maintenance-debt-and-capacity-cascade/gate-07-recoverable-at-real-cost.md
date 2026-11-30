# Gate 07 — Recoverable at real cost

Service, repair, parts, and replacement are reachable and bounded, with once-only charge and residual damage preserved.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Service action | scheduled service is paid upkeep | src/farmbench/engine/shop.ts#maintenanceDue |
| Shop repair | parts ordered then job completed | src/farmbench/engine/shop.ts#completeRepairJob |
| Parts order | missing parts create real delay | src/farmbench/engine/shop.ts#orderParts |
| Repair mutation | bounded condition gain for real cost | src/farmbench/engine/machinery.ts#repairMachine |
| Value gain bound | gain priced from same condition | src/farmbench/engine/machinery.ts#repairValueGainCents |
| Net NAV honesty | net NAV nets cost against gain | src/farmbench/engine/machinery.ts#repairNetNavCents |
| Downtime cost | calendar downtime keeps capacity lost | src/farmbench/engine/machinery.ts#repairDowntimeDays |
| Residual damage | wear history retained after repair | src/farmbench/engine/machinery.ts#repairMachine |
| Replacement quote | sale quote from same condition | src/farmbench/engine/machinery.ts#machineSaleQuoteCents |
| Custom-hire fallback | contractor completion keyed once | src/farmbench/engine/finance.ts#customWorkCompletionKey |

Verdict: Partial

Evidence class: source-verified with noted gap
