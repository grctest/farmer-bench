# Stage 3 — Breach pricing

**Verdict: Works.** Continuing through a cutoff is not score-neutral: it records a violation, routes complaints and posts a cash debit.

**Design intent.** `lat.md/compliance-trade.md` expects a real financial penalty; the prompt asks whether stops and penalties are real.

**Source-verified trace (S).**
- `spray-ticket-terms.ts#priceSprayStopBreach` (`:266-318`): with no breach returns the state untouched and `stopCostHours:0` (`:291-298`); with a breach calls `recordViolation(state,{kind:'spray_drift',fieldId})` (`:299-302`) and `applySprayDriftComplaints(...)` (`:303-311`), then returns `{breached:true, reasons, state:routed, stopCostHours:SPRAY_STOP_COST_HOURS}` (`:312-317`).
- `crop-operations.ts:873-875` prices `stopPenaltyCents = stopPricing.breached ? stopCostHours * SPRAY_STOP_HOURLY_COST_CENTS : 0`; `:887-930` emits a `SPRAY_STOP_BREACH` notice and posts a balanced `crop_protection`/`cash` ledger entry and cash debit.
- `compliance.ts:776-794` extracts field ids from breach notices for downstream compliance bookkeeping.

**Runtime probe (R).** Breach detection was probed; the ledger posting is source-verified only (stateful, no `bun`).

**What works / gaps.** Real violation + complaint + cash penalty; clean tickets are untouched. Gap: `stopCostHours` is a fixed constant (`SPRAY_STOP_COST_HOURS`) independent of how far over the cutoff the weather was, so severity is binary — a minor wind excess costs the same as a downpour.

**Fix.** Scale `stopCostHours` by exceedance magnitude (e.g., `windKph - max`, `precipMm - rainRisk`) with a published cap (Medium: `spray-ticket-terms.ts#priceSprayStopBreach`, `SPRAY_STOP_COST_HOURS`).
