# Stage 2: Bulk tiers and purchase — fuel-logistics farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — tiers, catalog/macro/shock quote and integer litres are correct; caller cannot set price in `refuel`, but work-order burn uses a different price basis.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| 500/1000 L tiers | `FUEL_BULK_DISCOUNT_TIERS` `fuel-pricing.ts:4-7` (2%/5%), `fuelBulkDiscountRate:15-23` | source-verified | pass |
| Integer litres | `Number.isSafeInteger(litres) && litres>0` `machinery-logistics.ts:497` | source-verified | pass |
| Shared quote | `dieselQuoteCentsPerL` `machinery.ts:1152-1183` (catalog base, shock multiplier, macro), used by refuel `:519-527` and inputs `inputs.ts:954` | source-verified | pass |
| No caller price arg | `refuel` handler reads only machineId/litres/source/grade (`:495-508`); no `priceCents` accepted | source-verified | pass |
| Delivery fee | `fuelDeliveryCostCents` `fuel-pricing.ts:31-43` (fee 15c/L then tier) used `machinery-logistics.ts:683,910` | source-verified | pass |
| Canonical price ownership | pump branch premium vs yard tier, both from shared quote | source-verified | pass |
| Burn price divergence | `postWorkOrderCosts` `scheduler/index.ts:1698-1721` uses `DIESEL_PRICE_CENTS_PER_L*shock` (no catalog/macro/tier/fee) | source-verified | **gap (F1)** |

## Complete trace
- **Tool**: `refuel` yard branch when `machineId` empty (`machinery-logistics.ts:529-531`), machine branch otherwise.
- **Dispatcher**: generated schema keys include `machineId`, `litres`, `source`, `grade`, `machine_id` (fallback JSON).
- **Ledger**: shared quote → tiered cost → prepaid posting at delivery.
