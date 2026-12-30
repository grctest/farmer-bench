# Stage 3 — Seed/plug and fertility costs

## Scope

Verify `seedCostCentsPerAcre`, `nitrogenCostCentsPerAcre`,
`fertilizerNutrientApplication` and `applyCropNutrientUptake` drive a real
source-derived cost stack for each cut cycle, that seed expense posts once
through `postLedgerEntry`, that a caller cannot supply a zero-cost input, and
that the flower enterprise margin includes these costs.

## Verdict

**Partially functional** (`source-verified`). The seed/plug and fertility flows
are live in the general ledger and agronomy, but the flower enterprise budget
omits both cost lines, so its published net margin is not a true net margin
(**FBE-07**, High). Runtime path not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Seed and plug SKUs exist | `catalog/data/products/seed.json`: `seed-cut_flowers` 8c/seed, `seed-sunflower_flowers` 12c/seed, `plug-cut_flowers` 45c/cell, `plug-sunflower_flowers` 60c/cell | source-verified |
| Seed cost indicator | `catalog/economics.ts#seedCostCentsPerAcre` resolves `seed-${cropId}` and the `seeds/ac` rate: 45,000 × 8 = 360,000c/ac (`cut_flowers`), 18,000 × 12 = 216,000c/ac (`sunflower_flowers`) | source-verified (derived arithmetic) |
| Nitrogen indicator | `catalog/economics.ts#nitrogenCostCentsPerAcre` uses `nitrogen_reference_lb_ac` (130 / 95) × `fertilizer-n` 55c/lb = 7,150c/ac / 5,225c/ac | source-verified (derived arithmetic) |
| Seed expense reaches ledger once | `order_input` → `placeInputOrder` posts prepaid_expenses/cash; morning `deliverDueInputOrders` posts inventory/prepaid; planting `scheduler/index.ts` posts one `Crop seed use <crop> (work order <id>)` entry (debit `seed`, credit inventory/cash) after `consumeSeedInventoryForPlantOrder` | source-verified |
| Seed expense is state-priced | amount = consumed seed inventory `valueCents` (fallback to `seedExpenseCents`), never a caller price; `order_input` reads catalog `base_price` | source-verified |
| Fertilizer application is live | `fertilizerNutrientApplication` (`fertilizer.ts`, called from `crop-operations.ts` in the spray/fertilizer operation) converts product + rate to nutrient mass; operation purchase/application posts the input cost through the normal input/operations ledger | source-verified |
| Crop nutrient uptake is live for flowers | `nutrient-demand.ts` defines `cut_flowers` and `sunflower_flowers` uptake baselines/shapes (three tables); `agronomy.ts` calls `applyCropNutrientUptake` on each daily agronomy tick; harvest settles removal via `settleCropNutrientsAtHarvest` using `flowerBunchesToPounds` | source-verified |
| Enterprise margin includes seed/fertility | **No.** `flowerEnterpriseBudget` cost stack contains only `labour`, `cooler`, `packing`, `cullLoss`; no seed/plug or fertility line is read | source-verified (defect) |

## Complete trace

- **Public tools / actions:** `order_input` (order 51, domain `inputs`, phase
  `M/A/E`), `plant_field` / harvest operation creation (`field-work.ts`),
  `spray_field` / fertilizer operation for N (phase `M/A/E`).
- **Schema / registration / availability:** `order_input` uses
  `inputActionSchema('order_input')`; accepts `product`, `quantity`/`qty`,
  `supplier`, `variety`, `deliveryDay`; no price input. `plant_field` declares
  required alternatives (`field_id`, `crop`, `seed_units`). All are admitted in
  their phases by `availableToolsForState`.
- **Handler:** `order_input` → `placeInputOrder`; planting → `createPlantWorkOrder`
  → scheduler `consumeSeedInventoryForPlantOrder` + ledger post; fertilizer →
  `fertilizerNutrientApplication`; agronomy → `applyCropNutrientUptake`.
- **Engine mutation:** seed inventory lot created on delivery and consumed on
  planting; soil nutrient pools reduced by uptake; ledger accounts
  `prepaid_expenses`, `inventory`, `seed`, `cash`; `cropStand.soilNutrientUptakeKgHa`
  persisted; harvest `settleCropNutrientsAtHarvest`.
- **Scheduler / Night:** `deliverDueInputOrders` runs on the morning phase;
  `runScheduler` posts the seed-use entry on planting dispatch; daily agronomy
  tick runs nutrient uptake.
- **Persisted state / invariants:** inventory lots, seed lots,
  `effectData.seedExpenseCents`/`seedSettled`, `cropStand.soilNutrientUptakeKgHa`,
  soil state; invariant hub checks ledger cash parity and inventory/soil bounds.
- **Observation / alert:** `pendingInputs` (paid but undelivered seed orders) is
  published by `buildObservation`; `cropEconomicIndicators` publishes the
  catalog cost band through `get_crop_guide`; `get_flower_enterprise_budget`
  does **not** expose seed/fertility spend.
- **Ledger / NAV:** seed cost is expensed at planting (`seed` debit); unspent
  seed remains inventory NAV; prepaid orders sit in `prepaid_expenses` (NAV) and
  are converted to inventory on delivery.
- **Exact source symbols:** `catalog/economics.ts#seedCostCentsPerAcre`,
  `#nitrogenCostCentsPerAcre`; `engine/input-market.ts#placeInputOrder`,
  `#deliverDueInputOrders`; `engine/scheduler/index.ts:1502` seed-use posting;
  `engine/fertilizer.ts#fertilizerNutrientApplication`;
  `engine/crop-nutrients.ts#applyCropNutrientUptake`;
  `engine/nutrient-demand.ts` flower tables; `engine/flower-enterprise.ts#flowerEnterpriseBudget`
  (missing lines).

## Finding

- **FBE-07 (High):** the flower enterprise cost stack omits seed/plug and
  fertility, so the budget's `marginCents` is overstated by all seed and N
  spend. See [findings-and-fixes.md](findings-and-fixes.md) for the exact fix in
  `flowerEnterpriseBudget` (new `seed` and `fertility` `FlowerCostProvenance`
  lines keyed to `seed`/`fertilizer` ledger postings and crop/year).
