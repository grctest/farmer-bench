# Gate 06 — Observable and actionable

Gate 6 requires that storage and cold-chain alerts disclose severity, lot ids, deadline and enabling tool before refusal.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Postharvest alerts | Alerts disclose severity, lot ids and enabling tool | `src/farmbench/engine/observe-alerts.ts#postharvestAlerts` |
| Enabling tool | Notice enabling-tool linkage resolves to a registered action | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Observation | Build-observation surfaces storage and cold-chain state | `src/farmbench/engine/observe.ts#buildObservation` |
| Forage alerts | Forage alerts name spoilage and combustion risk | `src/farmbench/engine/forage.ts#forageAlerts` |
| Tank notice | Tank dump notice discloses warm/missed-pickup cause | `src/farmbench/engine/dairy-operations.ts#tankDumpNotice` |
| Cooler gate | Cooling and capacity gates surface before florist refusal | `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` |
| Honey status | Food-safety status discloses hold and taint | `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` |
| Fish status | Pond status and grade surface in observation | `src/farmbench/engine/animal-enterprises.ts#fishPondStatus` |
| Pre-sale view | Pre-sale storage-risk view warns before elevator refusal | `src/farmbench/engine/drying.ts#preSaleStorageRiskView` |
| Deadlines | Named deadlines order action before irreversible loss | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |

Verdict: Pass

Evidence class: source-verified
