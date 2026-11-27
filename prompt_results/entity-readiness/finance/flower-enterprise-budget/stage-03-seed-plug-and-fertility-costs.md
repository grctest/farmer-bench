# Stage 3 — Seed/plug and fertility costs

**Gate result:** Exposed ✓ (generic cost helpers) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (FBE-01, FBE-03).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/enterprise-economics.md`, `lat.md/nutrient-herd-detail.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Seed cost derives from catalog rate × SKU price | `catalog/economics.ts#seedCostCentsPerAcre:89-120`, `#findSeedProduct:239-244` | source-verified | Effective ✓ (generic) |
| N cost derives from `nitrogen_reference_lb_ac` × fertilizer price; null ref → 0 | `economics.ts#nitrogenCostCentsPerAcre:123-137` | source-verified | Effective (zero-default trap) |
| Fertilizer applications mutate soil N/P/K | `engine/fertilizer.ts#fertilizerNutrientApplication`; `engine/crop-nutrients.ts#applyCropNutrientUptake:187` | source-verified | Effective (known crops) |
| Seed expense posts once on delivery/planting | `input-market.ts:938`; `registry-work-order-planting.ts#postPlantingSeedExpense:381`; `ledger.ts#postLedgerEntry:141` | source-verified | Settled ✓ (generic) |
| No flower SKU/price → seed cost `null` | `economics.ts:93-96`; `catalog/data/products/` | source-verified | **Effective ✗** (FBE-03) |
| No flower fertility reference → N cost defaults to 0 | `economics.ts:127-129`; `catalog/data/crops/` | source-verified | **Effective ✗** (FBE-03) |
| No zero-cost caller guard for flower inputs | `input-market.ts:532`; `runner/tool-validation.ts:39` | source-verified | Effective ✗ (FBE-03) |

## Full trace

- **Public tool / action + schema.** `order_input`, `fertilise_field`, `apply_lime`, `get_crop_guide`; schemas at `tools/input-schema-fallbacks.ts:881`, validation at `runner/tool-validation.ts:39`.
- **Registration / availability predicate.** `registry.ts:714`; no flower crop id/SKU passes catalog validation.
- **Handler.** `economics.ts:89/123` derive costs; `placeInputOrder:532` posts deposit/cash; `postPlantingSeedExpense:381` posts seed expense at planting.
- **Engine mutation.** Generic soil/ledger mutation only; no flower cost.
- **Scheduler / Night caller.** `tick.ts:26-43` agronomy/finance slots.
- **Persisted state and invariants.** Ledger entries validated at `state/invariants.ts:102`; no flower entries.
- **Observation / alert.** `getCropGuide.advisoryEconomics` is `null` for flowers (`observability.ts:1499-1524`).
- **Ledger / NAV settlement.** `postLedgerEntry:141` live but no flower cost to post.
- **Exact symbols.** `economics.ts:89,123,167,239`; `fertilizer.ts`; `crop-nutrients.ts:187`; `input-market.ts:938`; `registry-work-order-planting.ts:381`; `ledger.ts:141`.

## Defects

FBE-03 (High): no flower cost stack and a null-N reference silently zeroes N cost; no caller zero-cost guard. FBE-01 (Critical): no crop row.
