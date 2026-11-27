# Stage 03 — Seed/plug and fertility costs

**Verdict: Partial — generic cost helpers live; no flower-specific per-cut stack.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `seedCostCentsPerAcre`, `nitrogenCostCentsPerAcre`, `fertilizerNutrientApplication`, `applyCropNutrientUptake` drive a flower cost stack | `catalog/economics.ts#seedCostCentsPerAcre:89-120`, `#nitrogenCostCentsPerAcre:123-137`; `engine/fertilizer.ts#fertilizerNutrientApplication`; `engine/crop-nutrients.ts` | Helpers are crop-generic and resolve `seed-cut_flowers`/`seed-sunflower_flowers` products where present; no per-cut accrual of these costs to a flower enterprise ledger | S |
| Seed expense posts once on delivery | `tools/registry/inputs.ts` input orders; `engine/input-market.ts#supplierOrderFill` | Generic input purchase posts ledger once; flower-specific attribution absent | S/CA |
| Caller cannot supply zero-cost input | `catalog/economics.ts` uses catalog SKU price; `inputs.ts` validates refuge/bounds (CA `machinery-labor.md#Inputs and upkeep`) | No caller cost label enters | S/CA |

## Complete trace

- **Public tool / schema**: `order_input`, `fertilise_field` (field_work domain), `get_field_budget`.
- **Handler / engine mutation**: `postLedgerEntry` debits `fertilizer`/`seed` and credits `cash` at input purchase; nutrient pools mutate in soil.
- **Scheduler / Night caller**: `engine/crop-nutrients.ts` per-tick uptake; `engine/agronomy.ts` quality fold.
- **Persisted state / invariants**: `state.inventory` seed lots, field soil nutrient pools; invariants bound applications.
- **Observation / alert**: `get_field_status`, `get_crop_guide`, `seedInventory` alerts.
- **Ledger / NAV**: costs post to ledger, but no enterprise-cost bucket exists (FBE-04).
- **Evidence class**: S/CA; no runtime probe.
