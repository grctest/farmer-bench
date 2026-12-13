# Stage 5: Interaction with the enterprise

Entity `biochar`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Uptake reaches quality | `amendmentUptakeFactor` multiplies the agronomy quality product (`src/farmbench/engine/agronomy.ts:1795`), which feeds `dailyQualityProduct` and yield (`src/farmbench/engine/phenology.ts:740-752`; `src/farmbench/engine/yield.ts:25-33`). | source-verified |
| Water reaches stand | `amendmentWaterFactor` multiplies the water channel (`src/farmbench/engine/agronomy.ts:1969`). | source-verified |
| Multi-season interaction | Active-record checks use absolute ordinals, so the 730-day effect remains live in the next crop year (`src/farmbench/engine/soil-amendments.ts:199-209`). | source-verified |
| Dependent reads | Status recomputes the same factors from persisted records (`src/farmbench/tools/registry/soil-amendments.ts:103-114`). | source-verified |
| Herd state | No direct herd path from biochar; no herd claim is made. | source-verified (N/A) |

## Trace

- Public tools: `apply_soil_amendment`, `get_amendment_status`.
- Engine mutation: record append (`src/farmbench/engine/soil-amendments.ts:308-355`); agronomy reads (`src/farmbench/engine/agronomy.ts:1795, 1969`).
- Scheduler/Night caller: agronomy per-tick pass.
- Persisted state/invariants: `field.amendments` (`src/farmbench/engine/state/invariants-extra.ts:497-511`).
- Observation: status handler.
- Ledger/NAV: expense at application.

## Findings

None at this stage.

## Stage verdict

**Pass.**
