# Stage 8 — Setbacks and environmental gates

Verifies setbacks are consumed at settlement and advisory readers are labeled.

| Claim | Evidence | Class |
|---|---|---|
| Setback rule | `engine/water-rights.ts#fieldWaterSetbackCheck:1035-1075` (well <30m & >15mm; water <10m & >20mm; house <15m & >25mm; efficacy 0.7) | source-verified |
| Consumed at settlement | `applyIrrigateCompletion:1186-1199` folds `setback.efficacyFactor` into `deliveryFactor` | source-verified |
| Advisory reader | `fieldWaterBudgetView:1417-1477` is read-only, with a live caller at `observability.ts:566` — prompt premise resolved | source-verified |
| No bypass | caller cannot change distances via irrigation args (field state only) | source-verified |

**Trace:** field setback distances → `fieldWaterSetbackCheck` → `deliveryFactor` → effective mm → soil/water logging. A documented reader that gates nothing is not present here.
**Verdict:** PASS.
