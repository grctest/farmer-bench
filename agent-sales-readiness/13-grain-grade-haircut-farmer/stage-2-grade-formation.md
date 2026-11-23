# Stage 2 — Grade formation

The agent needs a harvested or stored lot to carry a real grade that can be read back and priced. **This stage works**: `harvestGrade` and several override paths write a grade and a quality-derived `valueCentsPerUnit` into the inventory lot, storage aging can regrade it, and `get_inventory` returns the lot verbatim. The only gap is observability inside `buildObservation` (Stage 1), not state mutation.

## What works

- `harvestGrade` (`src/farmbench/engine/harvest.ts:80`) grades on moisture and test weight; it is called on the live harvest path at `src/farmbench/engine/crop-completion.ts:1098-1101` (and the zoned path at `src/farmbench/engine/crop-zones.ts:843`). The computed grade is written into `harvestToInventory` at `crop-completion.ts:1077-1104` together with `valueCentsPerUnit = round(crop.base_price.amount_cents × settledValueFactor)` (`:1102-1104`), where `settledValueFactor` folds quality, disease, malting, contract, forage, frost and worker-skill factors (`:1067-1075`). [[lat.md/crops#Yield and harvest]]
- Overrides are real: `phiViolated → 'sample'`, combine crack >8% → `sample`, malting/disease/quality grades take precedence (`crop-completion.ts:1076,1090-1101`).
- Stored lots age through `advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts:410`), called every night by the agronomy pass (`src/farmbench/engine/agronomy.ts:1410`); it can degrade `US No. 1 → US No. 2/3/sample` and regrades root crops via `regradedRootGrade` (`crop-quality.ts:444`, `src/farmbench/engine/application-constraints.ts:1368-1386`). [[lat.md/crops#Crop quality and rotation memory]]
- `get_inventory` (`src/farmbench/tools/registry/observe.ts:333-355`) exposes the stored lot unchanged, so the agent can read back exactly the grade the settlement code will consume.

## What is broken or missing for an AI agent

- **F-02 — no grade in the primary observation.** The grade is only reachable through a separate `get_inventory` call; `buildObservation` (`observe.ts:667`) carries no inventory/grade slice, so a one-call agent can act without seeing the very attribute that drives its edge.
- **No grade provenance in the observable record.** `harvestReport` (`crop-completion.ts:1105-1124`) records yield, quality history, cracked grain, protein and germination, but not the `GRADE_DISCOUNTS` rate that was applied or the reason a `sample` override fired. An agent cannot explain a realized haircut from the lot record alone.
- **F-06 — grade meaning is table-dependent.** The same string `sample` means a 15% haircut in `GRADE_DISCOUNTS` (`market-sale-paths.ts:22-37`) but a 40% haircut in `GRADE_MULTIPLIERS` (`:200-214`); the lot record stores only the label.

## How to fix

1. Project graded lots into `buildObservation` with their grade, applied rate and override reason, sourced from the same `gradeDiscountRate` used at settlement.
2. Persist a `gradeReason`/`gradeDiscountRate` on `harvestReport` when the grade is written at `crop-completion.ts:1090-1104`, and echo it in `sell_spot` result data (`markets.ts:654-668`).
3. Reconcile `GRADE_DISCOUNTS` and `GRADE_MULTIPLIERS` to one table or document explicitly which product classes use which (see stage 3).

## Evidence

Source-verified: `harvest.ts:80`; `crop-completion.ts:1067-1104`; `crop-zones.ts:843`; `crop-quality.ts:410,444`; `agronomy.ts:1410`; `application-constraints.ts:1368-1386`; `observe.ts:333-355,667`; `market-sale-paths.ts:22-37,200-214`. [[lat.md/crops#Yield and harvest]] [[lat.md/crops#Crop quality and rotation memory]]
