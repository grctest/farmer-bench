# Stage 4: Application

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `createFertilizerWorkOrder` (work orders) | `src/farmbench/tools/registry-work-orders.ts` |
| Reachable | Product inventory and cash, rate below the published ceiling | `lat.md/nutrient-herd-detail.md#Recommendations` |
| Executed | `applyFertilizerWorkOrder` debits inventory and posts the ledger | `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` |
| Effective | `applyCropNutrientUptake` reads the resulting soil pool | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` |
| Observable | Order guidance warns when the requested rate is below the recommendation | `lat.md/precision-agronomy.md#Soil testing` |
| Settled | One ledger posting per order id | `lat.md/crop-operations.md#Operation handlers` |
| Repeatable | Order-id-keyed posting | same |

## Trace and notes

- **F-04 (Medium):** the order path can credit a settled soil test (F-02) and applies fresh-N at a different freshness than settlement (F-03), so the fertiliser decision and the pool disagree about how much N the test represents.
- The N recommendation is advisory at order time: it warns but does not override the agent's rate (`lat.md/precision-agronomy.md#Soil testing`), so an over-application is the agent's choice, not a hidden clamp.
- Cash and inventory move once per order id; a replay settles the same effect data (`lat.md/crop-operations.md#Operation handlers`).

Findings: F-02, F-03 (shared).
