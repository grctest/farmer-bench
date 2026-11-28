# Stage 8 — Setbacks and environmental gates

Verifies setback rules are consumed at settlement.

| Claim | Evidence | Class |
|---|---|---|
| Setback rule | `engine/water-rights.ts#fieldWaterSetbackCheck:1035-1075` (well <30m & >15mm; water <10m & >20mm; house <15m & >25mm; efficacy 0.7) | source-verified |
| Consumed | `applyIrrigateCompletion:1186-1199` multiplies `deliveryFactor` by `setback.efficacyFactor` | source-verified |
| Advisory reader | `fieldWaterBudgetView:1417-1477` read-only with live caller (`observability.ts:566`) — prompt premise resolved | source-verified |
| No bypass | setback distances are field state, not irrigation args | source-verified |

**Trace:** field distances → setback check → delivery factor → effective mm → soil/water logging. No dead reader that gates nothing remains.
**Verdict:** PASS.
