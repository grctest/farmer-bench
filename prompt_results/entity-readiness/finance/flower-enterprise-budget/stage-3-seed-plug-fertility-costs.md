# Stage 3 — Seed/plug and fertility costs

**Stage verdict:** Not functional for the enterprise margin. Real catalog indicators and planting/nutrient ledger paths exist, but none of them enter `flowerEnterpriseBudget`'s cost stack (FBE-04).

**Persona:** seed `1`, default ruleset, standard opening scenario, 365-day horizon. Runtime not re-probed.

## End-to-end trace

- **Public tool/action & schema:** catalog indicators are published via the observability crop-guide path (`cropEconomicIndicators` at `observability.ts:1741`); no flower-budget tool exposes a seed/fertility line. `get_flower_enterprise_budget` schema (`markets-17.json`) has no such fields.
- **Registration/availability:** planting work orders and nutrient application tools are separately registered and available; they do not feed a flower-specific cost line.
- **Handler:** `catalog/economics.ts#seedCostCentsPerAcre` resolves `seed-<cropId>` and the seeded rate; `#nitrogenCostCentsPerAcre` resolves `fertilizer-n` and `nitrogen_reference_lb_ac`. Both are consumed only by `cropEconomicIndicators` → `specialtyCropEconomicsBand` (advisory estimate), not by `flowerEnterpriseBudget`. `applyCropNutrientUptake`/`fertilizerNutrientApplication` (nutrient system) and planting seed posting (`registry-work-order-planting.ts:1129` posts `seedCostCentsPerAcre × acres`) are real ledger paths but are not scoped by `cropId` in any flower budget reader.
- **Engine mutation:** seed expense posts once on delivery through `postLedgerEntry` in the planting work-order path; fertility posts on application. Neither posting is read by `flowerEnterpriseBudget` (which only filters `Flower cut labour (`, `Build flower cooler`/`Flower cooler `, `[batchId]`, and `Flower disposal: <cropId> (` memos).
- **Scheduler/Night:** no Night settlement of seed/fertility into the flower budget.
- **Persisted state/invariants:** general ledger only; no per-crop-year seed/fertility aggregate seam exists for the flower budget.
- **Observation/alert:** none — the budget's `costStack` has no seed/plug or fertility row, so the agent cannot see these costs in `buildObservation`.
- **Ledger/NAV settlement:** the cash spent on seed/fertility leaves `finance.cashCents` (so NAV cash is lower) but the flower margin does not carry it; margin is overstated relative to the true enterprise cost.
- **Exact source symbols:** `catalog/economics.ts#seedCostCentsPerAcre/#nitrogenCostCentsPerAcre/#cropEconomicIndicators`, `flower-enterprise.ts#FlowerCostProvenance/#flowerEnterpriseBudget:871-896`, `registry-work-order-planting.ts:1129`, `infrastructure-assets.ts` (none).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Seed/plug SKUs and rates exist for both crops | `products/seed.json`, crop JSON `seed_rates` | source-verified |
| Economics indicators compute seed/fertility per acre | `economics.ts#seedCostCentsPerAcre/#nitrogenCostCentsPerAcre` | source-verified |
| Indicators are not read by the flower budget | call-site grep; `flower-enterprise.ts` imports no economics module | source-verified (FBE-04) |
| `costStack` union lacks seed/fertility lines | `flower-enterprise.ts#FlowerCostProvenance.line` | source-verified (FBE-04) |
| No caller-supplied zero-cost input can reduce a flower cost line | budget sums persisted postings only | source-verified |

**Gates:** Exposed ✗ (no seed/fertility line) · Reachable ✗ · Executed ✗ for margin · Effective ✗ · Observable ✗ · Settled ⚠ (cash leaves state, margin omits it) · Repeatable ✗ for a true full-cost year.
