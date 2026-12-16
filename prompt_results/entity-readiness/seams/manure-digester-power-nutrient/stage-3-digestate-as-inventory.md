# Stage 3: Digestate as inventory

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Produced only by `settle_biogas_revenue` | `diversified-enterprises.ts:1290-1314` |
| Reachable | Requires a prior settlement | same |
| Executed | Inventory row `productId: digestate`, unit `kg`, quantity and value | `:1305-1314` |
| Effective | Value is booked to inventory with an `other_income` contra and a matching cash cost | `:1244-1277` |
| Observable | Lot id returned in tool data | `diversification.ts:374-375` |
| Settled | NAV counts the inventory lot once through the inventory bucket | `lat.md/scoring.md#NAV and outcomes` |
| Repeatable | Lot id is year-scoped per digester | `:1290` |

## Trace and notes

- **F-02 (High, shared):** after a retire/rebuild the lot id can repeat, leaving two inventory rows with one id, which breaks lot lookups by id and the once-only story.
- **F-03 (Medium):** relabelling is blocked by `byproductSaleGate` (`:303`) and the digestate is not a grain lot, but the lot is a generic `InventoryLotState` with no provenance field distinguishing it from a purchased input; sale paths rely on the product id alone.
- Inventory value is credited as income when minted and then charged to `fertilizer` as cost, so the revenue/cost story nets to `annualRevenue − handling`, not the reported gross.

Findings: F-02, F-03.
