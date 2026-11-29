# Stage 5: Multi-year maturation and the bearing gate — `cherry`

Verdict: **Partially functional (economic limit disclosed)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| age gate | `perennial-blocks.ts#harvestBlock:476-477` | source-verified | PASS — `NOT_BEARING` for age < 5 |
| one-year horizon honesty | `tools/registry/perennial-blocks.ts:495,556-572` | source-verified | PASS |
| multi-year state persists | `perennial-blocks.ts:250-257`; `state/field-state.ts` | source-verified | PASS |

**Trace/analysis:** age = `clock.yearIndex − establishedYearIndex + 1`; bearing requires 5, so a year-0 block is juvenile throughout the scored horizon. `get_perennial_profiles.noMonetizationPath` (`:495`) and the `paybackBeyondHorizon` warning (`:556-572`) keep the claim honest. **CH-01 (High)** — no in-year cherry income is possible; source-derived arithmetic, not runtime. Bearing path is reachable by source continuation at year index 4 only.
