# Stage 3 — Breach pricing

**Verdict: works.** Continuing through a cutoff is not score-neutral: it records a violation, routes complaints and posts a cash debit. **[source-verified]**

**Design intent.** `lat.md/compliance-trade.md` expects a real financial penalty; the prompt asks whether stops and penalties are real.

**Current source trace.**
- `spray-ticket-terms.ts#priceSprayStopBreach` (266-318): no breach → state untouched, `stopCostHours:0` (291-298); breach → `recordViolation(state,{kind:'spray_drift',fieldId})` (299-302) and `applySprayDriftComplaints(...)` (303-311), returning `{breached:true,reasons,state:routed,stopCostHours:SPRAY_STOP_COST_HOURS}` (312-317).
- `crop-operations.ts` (~873-875) prices `stopPenaltyCents = stopCostHours × SPRAY_STOP_HOURLY_COST_CENTS`; the following block emits a `SPRAY_STOP_BREACH` notice and posts a balanced `crop_protection`/`cash` ledger entry with a cash debit.
- `compliance.ts:776-794` extracts field ids from breach notices for downstream bookkeeping.

**Runtime probe.** Breach detection probed (stage 2); the ledger posting is source-verified only (stateful). **[source-verified]**

**What works / gaps.** Real violation + complaint + cash penalty; clean tickets are untouched. Gap: `stopCostHours` is a fixed constant independent of how far weather exceeded the cutoff, so severity is binary — a minor wind excess costs the same as a downpour. **[source-verified]**

**Fix (Medium).** Scale `stopCostHours` by exceedance (`windKph − max`, `precipMm − rainRisk`) with a published cap.
