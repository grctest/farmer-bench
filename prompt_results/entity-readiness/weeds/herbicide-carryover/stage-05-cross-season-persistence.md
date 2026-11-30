# Stage 5 — Cross-season persistence

**Verdict: fully functional (mechanics)** (source-verified). Carryover decays Nightly and persists on `FieldState`; `crop-operations.ts` stamps new residue at spray completion; `fieldMoaResistance` seeds opening resistance from prior work orders (`agronomy.ts:332`). Gates Exposed/Reachable/Executed/Effective/Observable/Settled PASS; Repeatable NOT VERIFIABLE (second season not re-probed). **Trace:** spray → residue stamp → nightly decay → year-boundary persistence → graded next-season planting/yield. **Evidence class:** `source-verified` mechanics; no runtime probe.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `CARRYOVER_PLANT_BACK_DAYS_PER_UNIT`, `PLANT_BACK_RESIDUE`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
