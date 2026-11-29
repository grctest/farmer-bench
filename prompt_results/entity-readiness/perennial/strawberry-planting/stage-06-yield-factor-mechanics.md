# Stage 6: Yield factor mechanics — `strawberry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| base/age/prune/overload terms | `perennial-blocks.ts:722-728` | source-verified | PASS |
| biennial ×(1−0.05) on non-advisory history | `perennial-blocks.ts:729-735` | source-verified | PASS |
| noise + clamp [0.6,1.2] + round | `perennial-blocks.ts:736-744` | source-verified | PASS |
| bounded persisted score | `perennial-blocks.ts#recordBlockYield:453` | source-verified | PASS — resolved |

**Trace/analysis:** with `biennialStrength = 0.05`, the biennial term needs at least two non-advisory records (`:729-735`), which a single 365-day run cannot supply; first-year harvest carries only age/care/load/noise terms. The same factor drives the provisional lot value and field-status readout via `perennialQualityFactorForField:799-806`. No runtime probe; no stage-specific finding.
