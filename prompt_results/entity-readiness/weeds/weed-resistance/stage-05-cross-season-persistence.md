# Stage 5 — Cross-season persistence

**Verdict: fully functional (mechanics)** (source-verified). `fieldMoaResistance` (`agronomy.ts:300-338`) seeds opening resistance from prior-year completed sprays via `projectResistanceTrajectory`, and the factor persists across the year boundary into settlement and the spray gate. Gates Exposed–Settled PASS; Repeatable NOT VERIFIABLE (no second season run). **Trace:** prior-year spray → stored work order → opening resistance → next-season gate. **Evidence class:** `source-verified` mechanics; no runtime probe.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `RESISTANCE_LIMIT`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
