# Stage 2 — Dynamics and live callers

**Verdict: fully functional** (source-verified). `application-constraints.ts#resistanceFactorAfterSpray:1516-1543` applies `RESISTANCE_SAME_MODE_TRIP = 2` (`:1516`), `RESISTANCE_UNDERDOSE_INCREMENT = 0.15` (`:1519`) and +0.05 tank-mix conflict; live callers at `agronomy.ts:392` and `spatial-nutrients-spray-health.ts:861` persist a real same-mode penalty. Gates Exposed/Reachable/Executed/Effective PASS; observable via `field-work-resistance.ts`; durable at invariants. **Trace:** completed spray → `resistanceFactorAfterSpray` → `fieldMoaResistance` → settlement (`agronomy.ts:1146`). **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `RESISTANCE_LIMIT`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
