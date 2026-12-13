# Stage 5: Interaction with the enterprise

Entities `mycorrhizal_inoculant` / `seed_treatment`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Uptake reaches quality | `amendmentUptakeFactor` multiplies the agronomy quality product (`src/farmbench/engine/agronomy.ts:1795`), feeding `dailyQualityProduct` and yield (`src/farmbench/engine/phenology.ts:740-752`; `src/farmbench/engine/yield.ts:25-33`). | source-verified |
| Seed treatment consumed once | A treated seed lot records the prepaid amendment at planting with no second ledger entry (`src/farmbench/engine/crop-completion.ts:1239-1253`). | source-verified |
| Dependent reads | Status recomputes the same factors from persisted records (`src/farmbench/tools/registry/soil-amendments.ts:103-114`). | source-verified |
| Herd state | No direct herd path from these biologicals; no herd claim is made. | source-verified (N/A) |

## Trace

- Public tools: `apply_soil_amendment`, `get_amendment_status`, planting tools.
- Engine mutation: record append (`src/farmbench/engine/soil-amendments.ts:308-355, 463-474`); agronomy read (`src/farmbench/engine/agronomy.ts:1795`).
- Scheduler/Night caller: agronomy per-tick pass.
- Persisted state/invariants: `field.amendments`.
- Observation: status handler.
- Ledger/NAV: expense at purchase/application; prepaid path books none.

## Findings

None at this stage; the double-charge concern no longer reproduces (the prepaid path posts no ledger entry).

## Stage verdict

**Pass.**
