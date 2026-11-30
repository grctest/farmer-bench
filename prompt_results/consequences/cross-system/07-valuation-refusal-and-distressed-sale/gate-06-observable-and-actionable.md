# Gate 06 — Observable and actionable

Gate 6 requires that observation and gates disclose cause, ids, deadline and enabling tool before the sale is lost.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Observation | Build-observation discloses cause, severity, ids and deadline | `src/farmbench/engine/observe.ts#buildObservation` |
| Enabling tool | Notice enabling-tool linkage resolves to a registered action | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Food safety | Food-safety status discloses hold and withdrawal | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Elevator matrix | Elevator matrix discloses moisture and dockage before sale | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Standing | Standing status discloses suspension and appeal | `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` |
| Livestock gate | Livestock gate discloses enabling tool for clearance | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Codes | Domain rejection codes surface refusals without harness faults | `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` |
| Canonical code | Canonical tool code normalises refusal identity | `src/farmbench/tools/tool-codes.ts#canonicalToolCode` |
| Deadlines | Named deadlines order action before the window closes | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Timing thin | Forced-window timing disclosure is convention-only | MISSING — `forced-window deadline assertion with enabling tool` |

Verdict: Partial

Evidence class: source-verified
