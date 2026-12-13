# Stage 5: Interaction with the enterprise

Entity `compost`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Uptake reaches quality | `amendmentUptakeFactor` multiplies the agronomy quality product (`src/farmbench/engine/agronomy.ts:1795`), which feeds `dailyQualityProduct` and yield (`src/farmbench/engine/phenology.ts:740-752`; `src/farmbench/engine/yield.ts:25-33`). | source-verified |
| Water reaches stand | `amendmentWaterFactor` multiplies the water channel (`src/farmbench/engine/agronomy.ts:1969`). | source-verified |
| N reaches soil | Per-tick amortised credit is applied to soil N before uptake (`src/farmbench/engine/agronomy.ts:1391-1394`; `src/farmbench/engine/crop-nutrients.ts:42-59`). | source-verified |
| Dependent reads | Status reads the persisted records and recomputes the same factors (`src/farmbench/tools/registry/soil-amendments.ts:103-114`). | source-verified |
| Herd state | No direct herd path from compost; no herd claim is made. | source-verified (N/A) |

## Trace

- Public tools: `apply_soil_amendment`, `get_amendment_status`.
- Engine mutation: record append (`src/farmbench/engine/soil-amendments.ts:308-355`); agronomy reads (`src/farmbench/engine/agronomy.ts:1391, 1795, 1969`).
- Scheduler/Night caller: agronomy per-tick pass.
- Persisted state/invariants: `field.amendments`.
- Observation: status handler.
- Ledger/NAV: expense at application.

## Findings

None at this stage. The effects reach the same quality/water/N paths used by settlement, and status reads persisted records.

## Stage verdict

**Pass.**
