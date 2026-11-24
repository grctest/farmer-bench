# Stage 4 — Morale and retention (seasonal hiring, v4)

Reported resignation risk now genuinely drives attrition — the v3 coupling gap is closed.

**Works (FIXED SH-4).** `src/farmbench/engine/labor-system.ts:755-769` gates the Night quit draw on `Math.max(QUIT_PROBABILITY, resignationRisk(updated.fatigue, (state.labour?.payrollOverdueDays ?? 0) > 0))`, importing `resignationRisk` from `crew-morale.ts` (`:6`). `moraleBand`/`resignationRisk` (`src/farmbench/engine/crew-morale.ts:3-15`) are published through `workerPerformanceReport`. Pay lateness now raises the quit probability rather than only the readout.

**Residual.** No worker-level `payAccruedCents`/`payrollOverdueDays` readout in observation (SH-6), so the agent still cannot see *which* hand is at risk without an explicit id-based query.
