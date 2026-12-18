# fertilizer-n (Nitrogen, catalog price) — FarmBench individual-entity readiness audit

Input: `fertilizer-n` (Nitrogen, catalog price). Prompt:
`prompts/plan-prompt/input-01-nitrogen-fertilizer.md`.

Persona record (declared, not exercised): seed `1` (fixed), ruleset `realism_v1`,
canonical opening `standard`, 365-day / 4-phase horizon (1,460 ticks).
No live provider and no fixed-seed dispatcher probe were run (no operator
authorization); runtime behavior was **not re-probed**. All current findings are
**source-verified** against `src/` and the non-test `lat.md/` design docs;
the prior report in this folder is treated as a historical lead only.

## Overall verdict

- **Overall: Partially functional**
- **Technical support:** the loop is source-live end to end — catalog-backed
  identity, single-debit purchase with morning inventory delivery, work-order
  application that moves N into the soil pool with beta-shaped uptake, burn /
  split / fall / top-dress penalties, observation and invariant coverage.
  It is degraded by one caller-trust defect in the N retention factor and by
  advertised-but-unusable / unusable-but-advertised tool arguments.
- **Economic viability: not established.** No fixed-seed N-rate counterfactual
  was executed and a source-only audit cannot prove entity profitability.

## Stage index (section 3)

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Identity and catalog | fully functional | [stage-1](stage-1-identity-and-catalog.md) |
| 2 | Purchase and inventory | fully functional | [stage-2](stage-2-purchase-and-inventory.md) |
| 3 | Application mechanics | partially functional | [stage-3](stage-3-application-mechanics.md) |
| 4 | Best and worst use | partially functional | [stage-4](stage-4-best-and-worst-use.md) |
| 5 | Enterprise interaction | fully functional | [stage-5](stage-5-enterprise-interaction.md) |
| 6 | Observation and alerts | fully functional | [stage-6](stage-6-observation-and-alerts.md) |
| 7 | Failure modes and recovery | partially functional | [stage-7](stage-7-failure-modes-and-recovery.md) |
| 8 | Profit and repeatability | not verifiable | [stage-8](stage-8-profit-and-repeatability.md) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | F-N-1 |
| Medium | 3 | F-N-2, F-N-3, F-N-4 |
| Low | 2 | F-N-5, F-N-6 |

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/products/fertilizer.json#fertilizer-n` — 55c/lb,
  `price_index: fertilizer`, `supplier_id: coop_standard`, provenance `low`.
- `src/farmbench/catalog/products.ts#ProductCatalogSchema`, `#loadProductCatalog`,
  `#parseProductCatalog`; `src/farmbench/catalog/schemas.ts#CROP_IDS` (includes `corn`).
- `src/farmbench/engine/fertilizer.ts#isFertilizerProductId`,
  `#fertilizerNutrientApplication`, `#nitrogenRetentionForApplication`.
- `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder`,
  `#nitrogenRetentionEfficacyForOrder`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`;
  `src/farmbench/engine/soil.ts#applyNutrients`, `#applyNutrientFlux`.
- `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`,
  `#settleCropNutrientsAtHarvest`; `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`.
- `src/farmbench/tools/registry/field-work.ts#fertilise_field` (order 16, action `fertilize`);
  `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`.
- `src/farmbench/engine/input-market.ts#placeInputOrder`, `#deliverDueInputOrders`;
  `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/ledger.ts#postLedgerEntry`;
  `src/farmbench/engine/scoring.ts#scoreFarmRun`;
  `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Scope guardrail confirmed source-verified: corn `nitrogen_reference_lb_ac: 148`
(`catalog/data/crops/corn.json:103`) and N removal `0.9 lb/bu`
(`engine/nutrient-demand.ts:298`).
