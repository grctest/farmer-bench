# Stage 6: Yield factor mechanics — `cherry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| base + age term | `perennial-blocks.ts#perennialBlockFactor:722-723` | source-verified | PASS |
| unpruned ×0.85 / overload cap 0.25 | `perennial-blocks.ts:724-728` | source-verified | PASS |
| biennial ×(1−0.1) on non-advisory history | `perennial-blocks.ts:729-735` | source-verified | PASS |
| noise + clamp [0.6,1.2] + round 1e-3 | `perennial-blocks.ts:736-744` | source-verified | PASS |
| bounded persisted score | `perennial-blocks.ts#recordBlockYield:453` | source-verified | PASS — resolved |

**Trace/analysis:** every term is consumed in the function `harvestBlock:489` calls; advisory observations filtered by `entry.advisory !== true` (`:729`). `perennialQualityFactorForField:799-806` exposes the same factor to field status. Seed noise uses `uniform(seed,'agronomy.yield_noise',clock.day,phase,0)`. No runtime probe; no stage-specific finding.
