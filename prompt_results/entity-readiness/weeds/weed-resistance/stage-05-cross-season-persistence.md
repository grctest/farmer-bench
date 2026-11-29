# Stage 5 — Cross-season persistence

**Verdict: fully functional (mechanics)** (source-verified). `fieldMoaResistance` (`agronomy.ts:300-338`) seeds opening resistance from prior-year completed sprays via `projectResistanceTrajectory`, and the factor persists across the year boundary into settlement and the spray gate. Gates Exposed–Settled PASS; Repeatable NOT VERIFIABLE (no second season run). **Trace:** prior-year spray → stored work order → opening resistance → next-season gate. **Evidence class:** `source-verified` mechanics; no runtime probe.
